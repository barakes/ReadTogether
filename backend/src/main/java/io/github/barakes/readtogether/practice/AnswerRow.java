package io.github.barakes.readtogether.practice;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** One question in a practice: what was asked, the skill it practises, and how many tries it took. */
@Entity
@Table(name = "answers")
public class AnswerRow {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "practice_id", nullable = false)
    private Long practiceId;

    @Column(name = "item_id", nullable = false, length = 40)
    private String itemId;

    @Column(nullable = false, length = 40)
    private String skill;

    @Column(nullable = false)
    private Integer tries;

    protected AnswerRow() {
    }

    public AnswerRow(Long practiceId, String itemId, String skill, Integer tries) {
        this.practiceId = practiceId;
        this.itemId = itemId;
        this.skill = skill;
        this.tries = tries;
    }
}
