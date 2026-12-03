-- Parents sign in; children are only a nickname under a parent; practices and their answers under a child.
-- Deleting a parent deletes everything under them (ON DELETE CASCADE), all the way down.

CREATE TABLE parents (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    -- Kept lower-case, so the same address can't sign up twice.
    email         VARCHAR(254) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL
);

-- A sign-in. Only the token's SHA-256 is kept: whoever reads this table can't sign in with it.
CREATE TABLE auth_tokens (
    token_hash VARCHAR(64) PRIMARY KEY,
    parent_id  BIGINT      NOT NULL REFERENCES parents (id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX auth_tokens_parent ON auth_tokens (parent_id);

CREATE TABLE children (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    parent_id  BIGINT      NOT NULL REFERENCES parents (id) ON DELETE CASCADE,
    nickname   VARCHAR(20) NOT NULL,
    theme      VARCHAR(10) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX children_parent ON children (parent_id);

CREATE TABLE practices (
    id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    child_id BIGINT      NOT NULL REFERENCES children (id) ON DELETE CASCADE,
    world    VARCHAR(10) NOT NULL,
    done_at  TIMESTAMPTZ NOT NULL
);
CREATE INDEX practices_child ON practices (child_id, done_at);

CREATE TABLE answers (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    practice_id BIGINT      NOT NULL REFERENCES practices (id) ON DELETE CASCADE,
    item_id     VARCHAR(40) NOT NULL,
    skill       VARCHAR(40) NOT NULL,
    tries       INTEGER     NOT NULL
);
CREATE INDEX answers_practice ON answers (practice_id);
