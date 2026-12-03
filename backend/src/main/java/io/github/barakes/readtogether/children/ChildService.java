package io.github.barakes.readtogether.children;

import java.time.Clock;
import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.barakes.readtogether.Errors;

@Service
public class ChildService {

    public static final Set<String> THEMES = Set.of("animals", "sport", "space");
    static final int MAX_CHILDREN = 6;

    private final ChildRepository children;
    private final Clock clock;

    public ChildService(ChildRepository children, Clock clock) {
        this.children = children;
        this.clock = clock;
    }

    @Transactional
    public Child add(Long parentId, String nickname, String theme) {
        String name = nickname == null ? "" : nickname.strip();
        if (name.isEmpty() || name.length() > 20) {
            throw new Errors.BadRequest("A nickname is 1 to 20 characters");
        }
        if (theme == null || !THEMES.contains(theme)) {
            throw new Errors.BadRequest("The world is animals, sport or space");
        }
        if (children.countByParentId(parentId) >= MAX_CHILDREN) {
            throw new Errors.BadRequest("At most 6 children in one account");
        }
        return children.save(new Child(parentId, name, theme, clock.instant()));
    }

    @Transactional(readOnly = true)
    public List<Child> of(Long parentId) {
        return children.findByParentIdOrderById(parentId);
    }

    /** This parent's child, or 404 (also when it's another parent's). */
    @Transactional(readOnly = true)
    public Child get(Long parentId, Long childId) {
        return children.findByIdAndParentId(childId, parentId).orElseThrow(Errors.NotFound::new);
    }

    /** Deletes the child and, through the database, its practices. */
    @Transactional
    public void delete(Long parentId, Long childId) {
        children.delete(get(parentId, childId));
    }
}
