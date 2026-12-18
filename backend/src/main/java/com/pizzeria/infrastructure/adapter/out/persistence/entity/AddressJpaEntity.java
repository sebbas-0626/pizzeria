package com.pizzeria.infrastructure.adapter.out.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "addresses")
@Getter
@Setter
/* esta clase representa una dirección en la base de datos, para fines de persistencia */
public class AddressJpaEntity {

    @Id
    @Column(name = "id", nullable = false)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(nullable = false, length = 50)
    private String alias;

    @Column(nullable = false, length = 200)
    private String street;

    @Column(nullable = false, length = 100)
    private String city;

    @Column(length = 100)
    private String neighborhood;

    @Column(columnDefinition = "text")
    private String reference;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    // La columna is_default no se mapea: sin requisito que la defina, se queda en el valor por
    // defecto de la base y nadie la escribe. Mapearla sólo para escribir false sería ruido.
}
