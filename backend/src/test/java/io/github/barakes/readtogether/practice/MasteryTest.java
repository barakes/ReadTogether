package io.github.barakes.readtogether.practice;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;

import io.github.barakes.readtogether.practice.Mastery.Answered;
import io.github.barakes.readtogether.practice.Mastery.SkillPlan;

class MasteryTest {

    private static final Instant NOW = Instant.parse("2026-12-03T10:00:00Z");

    /** Answers to one skill, oldest first, one a minute, the newest a minute ago. */
    private static List<Answered> answers(String skill, int... tries) {
        List<Answered> list = new ArrayList<>();
        for (int i = 0; i < tries.length; i++) {
            list.add(new Answered(skill, tries[i], NOW.minus(Duration.ofMinutes(tries.length - i))));
        }
        return list;
    }

    private static SkillPlan only(List<Answered> answers) {
        List<SkillPlan> plan = Mastery.plan(answers, NOW);
        assertEquals(1, plan.size());
        return plan.get(0);
    }

    @Test
    void alwaysRightTheFirstTimeIsNearlyMastered() {
        SkillPlan p = only(answers("pair:he-het", 1, 1, 1, 1, 1, 1, 1, 1));
        assertTrue(p.mastery() > 0.85, "mastery " + p.mastery());
        assertEquals(8, p.practiced());
    }

    @Test
    void oneLuckyAnswerIsNotMastery() {
        SkillPlan p = only(answers("pair:he-het", 1));
        assertEquals(0.75, p.mastery(), 0.001); // halfway from "not known" (½) to 1
    }

    @Test
    void recentAnswersCountMore() {
        // The same answers, in the opposite order: getting better beats getting worse.
        double improving = only(answers("pair:dalet-resh", 3, 3, 3, 1, 1, 1)).mastery();
        double slipping = only(answers("pair:dalet-resh", 1, 1, 1, 3, 3, 3)).mastery();
        assertTrue(improving > slipping, improving + " should be above " + slipping);
    }

    @Test
    void theSecondTryCountsHalf() {
        double second = only(answers("blend:2", 2, 2, 2, 2)).mastery();
        double first = only(answers("blend:2", 1, 1, 1, 1)).mastery();
        double third = only(answers("blend:2", 3, 3, 3, 3)).mastery();
        assertTrue(third < second && second < first);
    }

    @Test
    void weeksWithoutPracticeBringItBackTowardsNotKnown() {
        List<Answered> recent = answers("vowel:hiriq", 1, 1, 1, 1, 1);
        List<Answered> monthAgo = recent.stream()
                .map(a -> new Answered(a.skill(), a.tries(), a.at().minus(Duration.ofDays(28))))
                .toList();
        double now = only(recent).mastery();
        double later = only(monthAgo).mastery();
        assertTrue(later < now && later > Mastery.PRIOR, now + " then " + later);
    }

    @Test
    void theHardestComesFirstWithTheLargestWeight() {
        List<Answered> all = new ArrayList<>();
        all.addAll(answers("pair:he-het", 1, 1, 1, 1));
        all.addAll(answers("pair:dalet-resh", 3, 2, 3, 2));
        all.addAll(answers("pair:vav-nun", 1, 2, 1, 2));
        List<SkillPlan> plan = Mastery.plan(all, NOW);
        assertEquals(List.of("pair:dalet-resh", "pair:vav-nun", "pair:he-het"), plan.stream().map(SkillPlan::skill).toList());
        assertTrue(plan.get(0).weight() > plan.get(1).weight() && plan.get(1).weight() > plan.get(2).weight());
        // Even a mastered skill keeps a weight: it still comes up.
        assertTrue(plan.get(2).weight() > 0.2);
    }

    @Test
    void noAnswersNoPlan() {
        assertEquals(List.of(), Mastery.plan(List.of(), NOW));
    }
}
