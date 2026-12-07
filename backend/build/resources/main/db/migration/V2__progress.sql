-- What follows a child from device to device: the sticker each practice earned, and each world's level.

-- The friend the child played with (animals, sport or space): the sticker is that friend's sticker for the world.
-- Empty for practices kept before this column: the page then uses the child's friend.
ALTER TABLE practices ADD COLUMN theme VARCHAR(10);

-- Each world's level for a child, the latest one set (after a practice, or by the parent).
CREATE TABLE child_levels (
    child_id   BIGINT      NOT NULL REFERENCES children (id) ON DELETE CASCADE,
    world      VARCHAR(10) NOT NULL,
    level      SMALLINT    NOT NULL CHECK (level BETWEEN 1 AND 9),
    updated_at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (child_id, world)
);
