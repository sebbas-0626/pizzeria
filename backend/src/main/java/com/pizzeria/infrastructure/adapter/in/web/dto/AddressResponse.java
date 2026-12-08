package com.pizzeria.infrastructure.adapter.in.web.dto;

import java.time.Instant;
//este dto es para devolver la direccion de un usuario, no es para crearla, por eso no tiene el id del usuario
public record AddressResponse(
    Long id,
    String alias,
    String street,
    String city,
    String neighborhood,
    String reference,
    Instant createdAt
) {
}
