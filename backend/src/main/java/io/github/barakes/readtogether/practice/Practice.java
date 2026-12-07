package io.github.barakes.readtogether.practice;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** One practice a child finished, in one world. */
@Entity
@Table(name = "practices")
public class Practice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "child_id", nullable = false)
    private Long childId;

    @Column(nullable = false, length = 10)
    private String world;

    @Column(name = "done_at", nullable = false)
    private Instant doneAt;

    /** The friend the child played with: its sticker for this world goes in the album. None for older practices. */
    @Column(length = 10)
    private String theme;

    protected Practice() {
    }

    public Practice(Long childId, String world, Instant doneAt, String theme) {
        this.childId = childId;
        this.world = world;
        this.doneAt = doneAt;
        this.theme = theme;
    }

    public Long getId() {
        return id;
    }
}
