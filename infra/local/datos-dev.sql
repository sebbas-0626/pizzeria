-- =====================================================================================
-- Datos de ejemplo para el entorno local
-- =====================================================================================

INSERT INTO categories (name, description) VALUES
    ('Classic Pizzas', 'Traditional recipes'),
    ('Special Pizzas', 'Chef specials'),
    ('Drinks', 'Beverages')
ON CONFLICT (name) DO NOTHING;

INSERT INTO products (category_id, name, description, price) VALUES
    ((SELECT id FROM categories WHERE name = 'Classic Pizzas'), 'Margarita', 'Tomato, mozzarella, basil', 25000),
    ((SELECT id FROM categories WHERE name = 'Classic Pizzas'), 'Pepperoni', 'Tomato, mozzarella, pepperoni', 32000),
    ((SELECT id FROM categories WHERE name = 'Special Pizzas'), 'Hawaiian', 'Ham, pineapple', 30000)
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------------------
-- Usuarios de laboratorio (SOLO local; nunca usar estas claves fuera de esta máquina).
--
-- La API actual (modelo v1) no tiene endpoint de alta de personal: el registro público
-- siempre crea CLIENTE. Hasta F2 (US-104), el laboratorio siembra un ADMIN y un EMPLOYEE
-- directamente para poder probar el panel de personal. Las claves en claro están en
-- docs/development/entorno-local.md.
-- ---------------------------------------------------------------------------------------
INSERT INTO users (email, password_hash, first_name, last_name, phone, role, enabled) VALUES
    ('admin@pizzeria.local', '$2b$10$.dTEJZqr4cu/I6lpPFR.3ulVIUEEItlWDazfJNS6a1Qzn.8qxbDpu', 'Admin', 'Local', NULL, 'ADMIN', true),
    ('empleado@pizzeria.local', '$2b$10$sRkswqBwfIpD4IM9RN1Yj.alS/UnYAolxxZwldQJp7C6OvyK49xQS', 'Empleado', 'Local', NULL, 'EMPLOYEE', true)
ON CONFLICT DO NOTHING;
