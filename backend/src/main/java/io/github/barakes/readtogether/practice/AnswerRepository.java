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

    /** For each skill a child practised since `from`: how often it was asked, and how often right first time. */
    @Query("""
            select a.skill as skill, count(a) as asked, sum(case when a.tries = 1 then 1 else 0 end) as firstTry
            from AnswerRow a, Practice p
            where a.practiceId = p.id and p.childId = :childId and p.doneAt >= :from
            group by a.skill
            order by count(a) desc, a.skill""")
    List<SkillCount> countBySkill(Long childId, Instant from);
}
