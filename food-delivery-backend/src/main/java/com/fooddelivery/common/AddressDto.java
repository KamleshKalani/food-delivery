package com.fooddelivery.common;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AddressDto(
        @NotBlank @Size(max = 200) String street,
        @NotBlank @Size(max = 100) String city,
        @Size(max = 20) String postalCode
) {
    public Address toEntity() {
        return new Address(street.trim(), city.trim(), postalCode == null ? null : postalCode.trim());
    }

    public static AddressDto from(Address a) {
        return a == null ? null : new AddressDto(a.getStreet(), a.getCity(), a.getPostalCode());
    }
}
