package io.github.barakes.readtogether.practice;

import java.time.Clock;
import java.time.Duration;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.barakes.readtogether.Errors;
import io.github.barakes.readtogether.children.ChildService;

/** Keeping a child's practices, and the week in short for the parent. */
@Service
public class PracticeService {

    public static final List<String> WORLDS = List.of("listen", "twins", "blend", "read", "story", "write", "spell", "order", "match");
    private static final Pattern ITEM = Pattern.compile("[a-z0-9-]{1,40}");
    private static final Pattern SKILL = Pattern.compile("[a-z0-9:-]{1,40}");
    static final int MAX_ANSWERS = 20;
    static final int MAX_TRIES = 10;
    /** "Still hard": asked at least this often... */
    static final int HARD_MIN_ASKED = 3;
    /** ...and right first time less than this share of the time. The same rule as on the page. */
    static final double HARD_BELOW = 0.7;

    public record Answer(String itemId, String skill, Integer tries) {
    }

    public record SkillStats(String skill, long asked, long firstTry) {
    }

    public record Summary(Map<String, Long> practices, List<SkillStats> skills, List<String> stillHard) {
    }

    /** What the next practice in a world should lean on: each skill practised there, with its mastery and weight. */
    public record Plan(String world, List<Mastery.SkillPlan> skills) {
    }

    /** How far back answers count for the plan. */
    static final Duration PLAN_WINDOW = Duration.ofDays(60);

    private final PracticeRepository practices;
    private final AnswerRepository answers;
    private final Clock clock;

    public PracticeService(PracticeRepository practices, AnswerRepository answers, Clock clock) {
        this.practices = practices;
        this.answers = answers;
        this.clock = clock;
    }

    /** theme: the friend it was played with, for the album; none from pages older than the album on the server. */
    @Transactional
    public void save(Long childId, String world, List<Answer> given, String theme) {
        if (world == null || !WORLDS.contains(world)) {
            throw new Errors.BadRequest("The world is listen, twins, blend, read, story, write, spell, order or match");
        }
        if (theme != null && !ChildService.THEMES.contains(theme)) {
            throw new Errors.BadRequest("The friend is animals, sport or space");
        }
        if (given == null || given.isEmpty() || given.size() > MAX_ANSWERS) {
            throw new Errors.BadRequest("A practice has 1 to 20 answers");
        }
        for (Answer a : given) {
            if (a == null || a.itemId() == null || !ITEM.matcher(a.itemId()).matches()
                    || a.skill() == null || !SKILL.matcher(a.skill()).matches()
                    || a.tries() == null || a.tries() < 1 || a.tries() > MAX_TRIES) {
                throw new Errors.BadRequest("An answer is an item, a skill and 1 to 10 tries");
            }
        }
        Practice practice = practices.save(new Practice(childId, world, clock.instant(), theme));
        answers.saveAll(given.stream()
                .map(a -> new AnswerRow(practice.getId(), a.itemId(), a.skill(), a.tries()))
                .toList());
    }

    /** The last `days` days: practices in each world, each skill's counts, and what's still hard (hardest first). */
    @Transactional(readOnly = true)
    public Summary summary(Long childId, int days) {
        if (days < 1 || days > 90) {
            throw new Errors.BadRequest("Between 1 and 90 days");
        }
        var from = clock.instant().minus(Duration.ofDays(days));
        Map<String, Long> byWorld = new LinkedHashMap<>();
        WORLDS.forEach(w -> byWorld.put(w, 0L));
        practices.countByWorld(childId, from).forEach(c -> byWorld.put(c.getWorld(), c.getCount()));
        List<SkillStats> skills = answers.countBySkill(childId, from).stream()
                .map(c -> new SkillStats(c.getSkill(), c.getAsked(), c.getFirstTry()))
                .toList();
        return new Summary(byWorld, skills, stillHard(skills));
    }

    @Transactional(readOnly = true)
    public Plan plan(Long childId, String world) {
        if (world == null || !WORLDS.contains(world)) {
            throw new Errors.BadRequest("The world is listen, twins, blend, read, story, write, spell, order or match");
        }
        var now = clock.instant();
        var answered = answers.answersIn(childId, world, now.minus(PLAN_WINDOW)).stream()
                .map(a -> new Mastery.Answered(a.getSkill(), a.getTries(), a.getDoneAt()))
                .toList();
        return new Plan(world, Mastery.plan(answered, now));
    }

    static List<String> stillHard(List<SkillStats> skills) {
        return skills.stream()
                .filter(s -> s.asked() >= HARD_MIN_ASKED && (double) s.firstTry() / s.asked() < HARD_BELOW)
                .sorted(Comparator.comparingDouble(s -> (double) s.firstTry() / s.asked()))
                .map(SkillStats::skill)
                .toList();
    }

}
