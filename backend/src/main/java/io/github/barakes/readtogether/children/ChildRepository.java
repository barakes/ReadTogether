package io.github.barakes.readtogether.children;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ChildRepository extends JpaRepository<Child, Long> {

    List<Child> findByParentIdOrderById(Long parentId);

    /** A child only if it's this parent's: the way every request about a child starts. */
    Optional<Child> findByIdAndParentId(Long id, Long parentId);

    long countByParentId(Long parentId);
}
