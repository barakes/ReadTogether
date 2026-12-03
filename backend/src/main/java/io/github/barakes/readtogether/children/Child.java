package io.github.barakes.readtogether.children;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** A child, as little as possible: a nickname the parent chose, and the world (friend) the child picked. */
@Entity
@Table(name = "children")
public class Child {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "parent_id", nullable = false)
    private Long parentId;

    @Column(nullable = false, length = 20)
    private String nickname;

    @Column(nullable = false, length = 10)
    private String theme;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected Child() {
    }

    public Child(Long parentId, String nickname, String theme, Instant createdAt) {
        this.parentId = parentId;
        this.nickname = nickname;
        this.theme = theme;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public Long getParentId() {
        return parentId;
    }

    public String getNickname() {
        return nickname;
    }

    public String getTheme() {
        return theme;
    }
}
