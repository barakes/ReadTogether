package io.github.barakes.readtogether.children;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import io.github.barakes.readtogether.accounts.CurrentParent;

/**
 * GET    /api/children           -> [{id, nickname, theme}]   the signed-in parent's children
 * POST   /api/children           {nickname, theme} -> 201 {id, nickname, theme}
 * DELETE /api/children/{id}      -> 204; 404 if it isn't this parent's
 */
@RestController
public class ChildController {

    public record NewChild(String nickname, String theme) {
    }

    public record ChildView(Long id, String nickname, String theme) {
        static ChildView of(Child c) {
            return new ChildView(c.getId(), c.getNickname(), c.getTheme());
        }
    }

    private final ChildService children;
    private final CurrentParent current;

    public ChildController(ChildService children, CurrentParent current) {
        this.children = children;
        this.current = current;
    }

    @GetMapping("/api/children")
    public List<ChildView> list(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return children.of(current.of(authorization).getId()).stream().map(ChildView::of).toList();
    }

    @PostMapping("/api/children")
    @ResponseStatus(HttpStatus.CREATED)
    public ChildView add(@RequestHeader(value = "Authorization", required = false) String authorization,
                         @RequestBody NewChild body) {
        return ChildView.of(children.add(current.of(authorization).getId(), body.nickname(), body.theme()));
    }

    @DeleteMapping("/api/children/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@RequestHeader(value = "Authorization", required = false) String authorization,
                       @PathVariable Long id) {
        children.delete(current.of(authorization).getId(), id);
    }
}
