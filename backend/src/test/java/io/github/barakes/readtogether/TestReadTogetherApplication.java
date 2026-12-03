package io.github.barakes.readtogether;

import org.springframework.boot.SpringApplication;

/**
 * Runs the server on your computer with a temporary PostgreSQL in Docker, the same one the tests use:
 * no database to install and no passwords to set. Everything saved is gone when the server stops.
 * Docker has to be running.
 */
public class TestReadTogetherApplication {

    public static void main(String[] args) {
        SpringApplication.from(ReadTogetherApplication::main).with(TestcontainersConfiguration.class).run(args);
    }
}
