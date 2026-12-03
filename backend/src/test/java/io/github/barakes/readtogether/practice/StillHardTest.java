package io.github.barakes.readtogether.practice;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.List;

import org.junit.jupiter.api.Test;

import io.github.barakes.readtogether.practice.PracticeService.SkillStats;

class StillHardTest {

    @Test
    void askedEnoughAndBelowSeventyPercentHardestFirst() {
        var stats = List.of(
                new SkillStats("pair:he-het", 4, 4),      // 100%: fine
                new SkillStats("pair:dalet-resh", 4, 2),  // 50%: hard
                new SkillStats("vowel:hiriq", 2, 0),      // 0%, but asked only twice: not yet
                new SkillStats("blend:3", 10, 2),         // 20%: the hardest
                new SkillStats("pair:bet-kaf", 10, 7));   // exactly 70%: fine
        assertEquals(List.of("blend:3", "pair:dalet-resh"), PracticeService.stillHard(stats));
    }
}
