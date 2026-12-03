package io.github.barakes.readtogether.practice;

import java.time.Instant;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface PracticeRepository extends JpaRepository<Practice, Long> {

    interface WorldCount {
        String getWorld();

        long getCount();
    }

    @Query("""
            select p.world as world, count(p) as count from Practice p
            where p.childId = :childId and p.doneAt >= :from
            group by p.world""")
    List<WorldCount> countByWorld(Long childId, Instant from);
}
