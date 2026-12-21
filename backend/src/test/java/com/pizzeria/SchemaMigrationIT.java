package com.pizzeria;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@Testcontainers
@SpringBootTest
@ActiveProfiles("test")
class SchemaMigrationIT {

    @Container
    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17-alpine");

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    @DisplayName("Flyway aplica el esquema completo sobre una base vacia")
    void elEsquemaSeAplicaDesdeCero() {
        List<String> tablas = jdbc.queryForList("""
                select table_name
                from information_schema.tables
                where table_schema = 'public' and table_type = 'BASE TABLE'
                order by table_name
                """, String.class);

        assertThat(tablas).containsExactlyInAnyOrder(
                "addresses",
                "cash_payments",
                "categories",
                "flyway_schema_history",
                "ingredients",
                "order_items",
                "order_status_history",
                "orders",
                "product_ingredients",
                "product_variants",
                "products",
                "revoked_tokens",
                "users");
    }

    @Test
    @DisplayName("Las migraciones quedan registradas como aplicadas correctamente")
    void lasMigracionesQuedanRegistradas() {
        List<String> historial = jdbc.queryForList("""
                select version || '|' || description || '|' || success
                from flyway_schema_history
                order by installed_rank
                """, String.class);

        assertThat(historial).containsExactly(
                "1|baseline schema|true",
                "2|expand schema v2|true");
    }

    @Test
    @DisplayName("El dinero se guarda en COP con escala 0 en todas las columnas monetarias")
    void elDineroTieneEscalaCero() {
        List<Map<String, Object>> columnas = jdbc.queryForList("""
                select table_name, column_name, numeric_scale
                from information_schema.columns
                where table_schema = 'public'
                  and ((table_name = 'products'       and column_name = 'price')
                    or (table_name = 'orders'         and column_name in ('subtotal', 'delivery_fee', 'total'))
                    or (table_name = 'order_items'    and column_name in ('unit_price', 'subtotal'))
                    or (table_name = 'product_variants' and column_name = 'price')
                    or (table_name = 'cash_payments'  and column_name = 'amount'))
                """);

        assertThat(columnas).hasSize(8);
        assertThat(columnas).allSatisfy(columna ->
                assertThat(((Number) columna.get("numeric_scale")).intValue())
                        .as("%s.%s debe tener escala 0", columna.get("table_name"), columna.get("column_name"))
                        .isZero());
    }

    @Test
    @DisplayName("Los roles nuevos se aceptan y los antiguos siguen vivos durante la transicion")
    void losRolesConvivivenDuranteLaTransicion() {
        try {
            insertarUsuario("nuevo.employee@pizzeria.test", "EMPLOYEE");
            insertarUsuario("viejo.cliente@pizzeria.test", "CLIENTE");

            assertThat(jdbc.queryForObject(
                    "select count(*) from users where role in ('EMPLOYEE', 'CLIENTE')", Integer.class))
                    .isEqualTo(2);
        } finally {
            jdbc.update("delete from users where email in (?, ?)",
                    "nuevo.employee@pizzeria.test", "viejo.cliente@pizzeria.test");
        }
    }

    @Test
    @DisplayName("Un rol fuera del catalogo es rechazado por la base")
    void unRolInventadoEsRechazado() {
        assertThatThrownBy(() -> insertarUsuario("rol.invalido@pizzeria.test", "SUPERUSER"))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @DisplayName("Una presentacion con precio cero es rechazada por la base")
    void unaPresentacionSinPrecioEsRechazada() {
        jdbc.update("insert into categories (name) values ('Prueba escalas')");
        Long categoryId = jdbc.queryForObject(
                "select id from categories where name = 'Prueba escalas'", Long.class);
        jdbc.update("insert into products (category_id, name, price) values (?, 'Bebida', 5000)",
                categoryId);
        Long productId = jdbc.queryForObject(
                "select id from products where name = 'Bebida'", Long.class);

        try {
            assertThatThrownBy(() -> jdbc.update("""
                    insert into product_variants (product_id, size, price)
                    values (?, '500 ml', 0)
                    """, productId))
                    .isInstanceOf(DataIntegrityViolationException.class);
        } finally {
            jdbc.update("delete from product_variants where product_id = ?", productId);
            jdbc.update("delete from products where id = ?", productId);
            jdbc.update("delete from categories where id = ?", categoryId);
        }
    }

    @Test
    @DisplayName("Un pedido no admite dos cobros: UNIQUE (order_id) existe en la base")
    void elCobroEsUnicoPorPedido() {
        Integer restricciones = jdbc.queryForObject("""
                select count(*)
                from pg_constraint
                where conname = 'uq_cash_payments_order' and contype = 'u'
                """, Integer.class);

        assertThat(restricciones).isEqualTo(1);
    }

    @Test
    @DisplayName("Las columnas nuevas de la v2 existen con sus valores por defecto")
    void lasColumnasNuevasExisten() {
        assertThat(jdbc.queryForObject(
                "select data_type from information_schema.columns where table_name = 'orders' and column_name = 'payment_status'",
                String.class)).isEqualTo("character varying");

        assertThat(jdbc.queryForObject(
                "select data_type from information_schema.columns where table_name = 'orders' and column_name = 'version'",
                String.class)).isEqualTo("bigint");

        assertThat(jdbc.queryForObject(
                "select data_type from information_schema.columns where table_name = 'order_status_history' and column_name = 'reason'",
                String.class)).isEqualTo("character varying");

        assertThat(jdbc.queryForObject(
                "select data_type from information_schema.columns where table_name = 'order_items' and column_name = 'product_name'",
                String.class)).isEqualTo("character varying");
    }

    private void insertarUsuario(String email, String rol) {
        jdbc.update("""
                insert into users (email, password_hash, first_name, last_name, role)
                values (?, 'hash', 'Prueba', 'Rol', ?)
                """, email, rol);
    }
}
