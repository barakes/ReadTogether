package io.github.barakes.readtogether.practice;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Arrays;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import javax.sql.DataSource;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

import io.github.barakes.readtogether.Errors;

/**
 * What follows a child from device to device: each world's level, the worlds the parent hid,
 * and the album (a sticker for every practice).
 * Plain SQL: a level is set with one "insert, or update if it's there" (PostgreSQL's ON CONFLICT).
 */
@Service
public class ProgressService {

    static final int MAX_LEVEL = 9;
    /** The album shows the latest this many stickers. */
    static final int ALBUM_MAX = 500;

    /** One sticker: the world it was earned in, and the friend it was played with (none for older practices). */
    public record Sticker(String world, String theme) {
    }

    /** hidden: null when the parent never chose on a device that sends it (so a device's older choice still counts). */
    public record Progress(Map<String, Integer> levels, List<Sticker> album, List<String> hidden) {
    }

    private final JdbcClient jdbc;
    private final Clock clock;

    public ProgressService(DataSource dataSource, Clock clock) {
        this.jdbc = JdbcClient.create(dataSource);
        this.clock = clock;
    }

    public void setLevel(Long childId, String world, Integer level) {
        if (world == null || !PracticeService.WORLDS.contains(world)) {
            throw new Errors.BadRequest("The world is listen, twins, blend, read, story, write, spell, order or match");
        }
        if (level == null || level < 1 || level > MAX_LEVEL) {
            throw new Errors.BadRequest("A level is 1 to 9");
        }
        jdbc.sql("""
                        INSERT INTO child_levels (child_id, world, level, updated_at)
                        VALUES (:child, :world, :level, :at)
                        ON CONFLICT (child_id, world) DO UPDATE SET level = EXCLUDED.level, updated_at = EXCLUDED.updated_at""")
                .param("child", childId)
                .param("world", world)
                .param("level", level)
                .param("at", OffsetDateTime.ofInstant(clock.instant(), ZoneOffset.UTC))
                .update();
    }

    /** The worlds hidden from the child's home screen; at least one world stays shown. */
    public void setHidden(Long childId, List<String> worlds) {
        if (worlds == null || worlds.size() >= PracticeService.WORLDS.size()
                || !PracticeService.WORLDS.containsAll(worlds) || new HashSet<>(worlds).size() != worlds.size()) {
            throw new Errors.BadRequest("Hidden worlds are some of the worlds, each once, and not all of them");
        }
        jdbc.sql("UPDATE children SET hidden_worlds = :hidden WHERE id = :child")
                .param("hidden", String.join(",", worlds))
                .param("child", childId)
                .update();
    }

    public Progress of(Long childId) {
        Map<String, Integer> levels = new LinkedHashMap<>();
        jdbc.sql("SELECT world, level FROM child_levels WHERE child_id = :child ORDER BY world")
                .param("child", childId)
                .query((rs, row) -> Map.entry(rs.getString("world"), rs.getInt("level")))
                .list()
                .forEach(e -> levels.put(e.getKey(), e.getValue()));
        List<Sticker> album = jdbc.sql("""
                        SELECT world, theme FROM (
                            SELECT world, theme, done_at, id FROM practices WHERE child_id = :child
                            ORDER BY done_at DESC, id DESC LIMIT :max
                        ) latest ORDER BY done_at, id""")
                .param("child", childId)
                .param("max", ALBUM_MAX)
                .query((rs, row) -> new Sticker(rs.getString("world"), rs.getString("theme")))
                .list();
        String hidden = jdbc.sql("SELECT hidden_worlds FROM children WHERE id = :child")
                .param("child", childId)
                .query((rs, row) -> rs.getString("hidden_worlds"))
                .optional()
                .orElse(null);
        List<String> hiddenList = hidden == null ? null
                : hidden.isEmpty() ? List.of() : Arrays.asList(hidden.split(","));
        return new Progress(levels, album, hiddenList);
    }
}
