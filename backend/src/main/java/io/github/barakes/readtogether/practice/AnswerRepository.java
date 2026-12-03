package io.github.barakes.readtogether.practice;

import java.time.Instant;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface AnswerRepository extends JpaRepository<AnswerRow, Long> {

    interface SkillCount {
        String getSkill();

        long getAsked();

        long getFirstTry();
    }

    interface AnswerAt {
        String getSkill();

        int getTries();

        java.time.Instant getDoneAt();
    }

    /** Every answer of a child in one world since `from`, with when its practice was done. */
    @Query("""
            select a.skill as skill, a.tries as tries, p.doneAt as doneAt
            from AnswerRow a, Practice p
            where a.practiceId = p.id and p.childId = :childId and p.world = :world and p.doneAt >= :from""")
    List<AnswerAt> answersIn(Long childId, String world, Instant from);

    /** For each skill a child practised since `from`: how often it was asked, and how often right first time. */
    @Query("""
            select a.skill as skill, count(a) as asked, sum(case when a.tries = 1 then 1 else 0 end) as firstTry
            from AnswerRow a, Practice p
            where a.practiceId = p.id and p.childId = :childId and p.doneAt >= :from
            group by a.skill
            order by count(a) desc, a.skill""")
    List<SkillCount> countBySkill(Long childId, Instant from);
}
