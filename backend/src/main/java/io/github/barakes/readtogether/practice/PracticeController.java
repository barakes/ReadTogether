package io.github.barakes.readtogether.practice;

import java.util.List;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import io.github.barakes.readtogether.accounts.CurrentParent;
import io.github.barakes.readtogether.children.ChildService;
import io.github.barakes.readtogether.limits.AttemptLimiter;
import io.github.barakes.readtogether.limits.ClientAddress;
import io.github.barakes.readtogether.limits.TooManyAttemptsException;

/**
 * POST /api/children/{id}/practices  {world, answers: [{itemId, skill, tries}], theme} -> 204
 * GET  /api/children/{id}/progress -> {levels: {twins: 2, ...}, album: [{world, theme}, ...] (oldest first), hidden: [...]}
 * PUT  /api/children/{id}/levels/{world}  {level} -> 204
 * PUT  /api/children/{id}/hidden  {worlds: [...]} -> 204 (the worlds hidden from the child's home screen)
 * GET  /api/children/{id}/summary?days=7 -> {practices: {listen, twins, blend, read, story, write, spell, order, match}, skills: [...], stillHard: [...]}
 * GET  /api/children/{id}/plan?world=twins -> {world, skills: [{skill, mastery, practiced, weight}]}
 * All only for the signed-in parent's own child (404 otherwise).
 */
@RestController
public class PracticeController {

    /** theme: the friend the child played with, for the album (none from older pages). */
    public record NewPractice(String world, List<PracticeService.Answer> answers, String theme) {
    }

    public record NewLevel(Integer level) {
    }

    public record Hidden(List<String> worlds) {
    }

    private final PracticeService practices;
    private final ProgressService progress;
    private final ChildService children;
    private final CurrentParent current;
    private final AttemptLimiter practiceLimiter;
    private final ClientAddress clientAddress;

    public PracticeController(PracticeService practices, ProgressService progress, ChildService children,
                              CurrentParent current, AttemptLimiter practiceLimiter, ClientAddress clientAddress) {
        this.practices = practices;
        this.progress = progress;
        this.children = children;
        this.current = current;
        this.practiceLimiter = practiceLimiter;
        this.clientAddress = clientAddress;
    }

    @PostMapping("/api/children/{id}/practices")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void save(@RequestHeader(value = "Authorization", required = false) String authorization,
                     @PathVariable Long id, @RequestBody NewPractice body, HttpServletRequest request) {
        var child = children.get(current.of(authorization).getId(), id);
        limit(request);
        practices.save(child.getId(), body.world(), body.answers(), body.theme());
    }

    /** Levels and practices share one limit per address: both come from playing. */
    private void limit(HttpServletRequest request) {
        String address = clientAddress.of(request);
        if (practiceLimiter.isBlocked(address)) {
            throw new TooManyAttemptsException();
        }
        practiceLimiter.record(address);
    }

    @GetMapping("/api/children/{id}/progress")
    public ProgressService.Progress progress(@RequestHeader(value = "Authorization", required = false) String authorization,
                                             @PathVariable Long id) {
        var child = children.get(current.of(authorization).getId(), id);
        return progress.of(child.getId());
    }

    @PutMapping("/api/children/{id}/levels/{world}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void level(@RequestHeader(value = "Authorization", required = false) String authorization,
                      @PathVariable Long id, @PathVariable String world, @RequestBody NewLevel body,
                      HttpServletRequest request) {
        var child = children.get(current.of(authorization).getId(), id);
        limit(request);
        progress.setLevel(child.getId(), world, body.level());
    }

    @PutMapping("/api/children/{id}/hidden")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void hidden(@RequestHeader(value = "Authorization", required = false) String authorization,
                       @PathVariable Long id, @RequestBody Hidden body, HttpServletRequest request) {
        var child = children.get(current.of(authorization).getId(), id);
        limit(request);
        progress.setHidden(child.getId(), body.worlds());
    }

    @GetMapping("/api/children/{id}/plan")
    public PracticeService.Plan plan(@RequestHeader(value = "Authorization", required = false) String authorization,
                                     @PathVariable Long id, @RequestParam String world) {
        var child = children.get(current.of(authorization).getId(), id);
        return practices.plan(child.getId(), world);
    }

    @GetMapping("/api/children/{id}/summary")
    public PracticeService.Summary summary(@RequestHeader(value = "Authorization", required = false) String authorization,
                                           @PathVariable Long id, @RequestParam(defaultValue = "7") int days) {
        var child = children.get(current.of(authorization).getId(), id);
        return practices.summary(child.getId(), days);
    }
}
