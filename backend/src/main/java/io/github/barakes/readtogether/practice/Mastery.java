package io.github.barakes.readtogether.practice;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * How well a child knows each skill, from their answers: a number from 0 to 1.
 *
 * <ul>
 *   <li>An answer scores 1 if right the first time, ½ the second time, 0 after that.</li>
 *   <li>Recent answers count more: each older answer counts {@value #RECENCY} of the one after it.</li>
 *   <li>It starts from "not known yet" (½), as if there were one answer of ½ before the first, so a couple of
 *       lucky answers don't make a skill look mastered.</li>
 *   <li>Forgetting: for every week without practice, the distance from ½ shrinks by {@value #KEPT_PER_WEEK},
 *       so a skill left alone for a while comes back to be practised (spaced repetition).</li>
 * </ul>
 *
 * The weight decides how often a skill comes up in the next practice: {@value #TOP} − mastery, so the hardest
 * skill comes up about six times as often as a mastered one, and a mastered one still comes up.
 */
public final class Mastery {

    static final double RECENCY = 0.8;
    static final double PRIOR = 0.5;
    static final double PRIOR_WEIGHT = 1.0;
    static final double KEPT_PER_WEEK = 0.9;
    static final double TOP = 1.2;

    private Mastery() {
    }

    public record Answered(String skill, int tries, Instant at) {
    }

    public record SkillPlan(String skill, double mastery, int practiced, double weight) {
    }

    static double score(int tries) {
        return tries == 1 ? 1.0 : tries == 2 ? 0.5 : 0.0;
    }

    /** Each skill's mastery and weight, now. The weakest first. */
    public static List<SkillPlan> plan(List<Answered> answers, Instant now) {
        Map<String, List<Answered>> bySkill = new LinkedHashMap<>();
        answers.stream()
                .sorted(Comparator.comparing(Answered::at).reversed())
                .forEach(a -> bySkill.computeIfAbsent(a.skill(), k -> new ArrayList<>()).add(a));

        List<SkillPlan> plans = new ArrayList<>();
        bySkill.forEach((skill, newestFirst) -> {
            double weighted = PRIOR * PRIOR_WEIGHT;
            double weights = PRIOR_WEIGHT;
            double w = 1.0;
            for (Answered a : newestFirst) {
                weighted += w * score(a.tries());
                weights += w;
                w *= RECENCY;
            }
            double mastery = weighted / weights;
            double weeksAway = Duration.between(newestFirst.get(0).at(), now).toHours() / (24.0 * 7);
            mastery = PRIOR + (mastery - PRIOR) * Math.pow(KEPT_PER_WEEK, Math.max(0, weeksAway));
            plans.add(new SkillPlan(skill, round(mastery), newestFirst.size(), round(TOP - mastery)));
        });
        plans.sort(Comparator.comparingDouble(SkillPlan::mastery));
        return plans;
    }

    private static double round(double value) {
        return Math.round(value * 1000) / 1000.0;
    }
}
