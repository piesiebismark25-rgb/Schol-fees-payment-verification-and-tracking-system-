-- 001: core identity, access control, settings and audit trail.
-- All timestamps are UTC. Money is stored as BIGINT pesewas (added in later migrations).

CREATE TABLE roles (
    id           SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
    slug         VARCHAR(40)  NOT NULL,
    name         VARCHAR(80)  NOT NULL,
    description  VARCHAR(255) NOT NULL DEFAULT '',
    is_staff     TINYINT(1)   NOT NULL DEFAULT 1,
    PRIMARY KEY (id),
    UNIQUE KEY uq_roles_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE permissions (
    id           SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
    slug         VARCHAR(60)  NOT NULL,
    module       VARCHAR(40)  NOT NULL,
    description  VARCHAR(255) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_permissions_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE role_permissions (
    role_id       SMALLINT UNSIGNED NOT NULL,
    permission_id SMALLINT UNSIGNED NOT NULL,
    PRIMARY KEY (role_id, permission_id),
    CONSTRAINT fk_rp_role FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE CASCADE,
    CONSTRAINT fk_rp_permission FOREIGN KEY (permission_id) REFERENCES permissions (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE users (
    id                   INT UNSIGNED NOT NULL AUTO_INCREMENT,
    role_id              SMALLINT UNSIGNED NOT NULL,
    full_name            VARCHAR(150) NOT NULL,
    email                VARCHAR(190) NULL,
    phone                VARCHAR(30)  NULL,
    password_hash        VARCHAR(255) NOT NULL,
    status               ENUM('active','inactive') NOT NULL DEFAULT 'active',
    must_change_password TINYINT(1)   NOT NULL DEFAULT 0,
    last_login_at        DATETIME     NULL,
    password_changed_at  DATETIME     NULL,
    created_by           INT UNSIGNED NULL,
    created_at           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_email (email),
    KEY ix_users_role (role_id),
    CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles (id),
    CONSTRAINT fk_users_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Every login and password-reset attempt, used for lockout and rate limiting.
CREATE TABLE auth_attempts (
    id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    action      ENUM('login','password_forgot','password_reset') NOT NULL,
    identifier  VARCHAR(190) NOT NULL,
    ip_address  VARCHAR(45)  NOT NULL,
    succeeded   TINYINT(1)   NOT NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY ix_attempts_identifier (action, identifier, created_at),
    KEY ix_attempts_ip (action, ip_address, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- One-time reset tokens. Only the SHA-256 hash of the token is stored.
CREATE TABLE password_resets (
    id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id     INT UNSIGNED NOT NULL,
    token_hash  CHAR(64)     NOT NULL,
    expires_at  DATETIME     NOT NULL,
    used_at     DATETIME     NULL,
    issued_by   INT UNSIGNED NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_password_resets_token (token_hash),
    KEY ix_password_resets_user (user_id),
    CONSTRAINT fk_pr_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_pr_issued_by FOREIGN KEY (issued_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- "Forgot password" requests waiting for an administrator (no email delivery until Phase 10).
CREATE TABLE password_reset_requests (
    id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id      INT UNSIGNED NOT NULL,
    status       ENUM('pending','resolved','dismissed') NOT NULL DEFAULT 'pending',
    ip_address   VARCHAR(45)  NOT NULL,
    resolved_by  INT UNSIGNED NULL,
    resolved_at  DATETIME     NULL,
    created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY ix_prr_status (status, created_at),
    CONSTRAINT fk_prr_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_prr_resolved_by FOREIGN KEY (resolved_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE settings (
    setting_key  VARCHAR(80)  NOT NULL,
    value_json   TEXT         NOT NULL,
    updated_by   INT UNSIGNED NULL,
    updated_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (setting_key),
    CONSTRAINT fk_settings_user FOREIGN KEY (updated_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Append-only, hash-chained audit trail: each row's hash covers the previous row's hash,
-- so editing or deleting a past row breaks the chain and is detectable.
CREATE TABLE audit_logs (
    id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    occurred_at   DATETIME(6)  NOT NULL,
    actor_user_id INT UNSIGNED NULL,
    actor_name    VARCHAR(150) NOT NULL,
    actor_role    VARCHAR(40)  NOT NULL,
    action        VARCHAR(60)  NOT NULL,
    entity_type   VARCHAR(40)  NULL,
    entity_id     VARCHAR(64)  NULL,
    ip_address    VARCHAR(45)  NULL,
    user_agent    VARCHAR(255) NULL,
    details_json  TEXT         NULL,
    prev_hash     CHAR(64)     NOT NULL,
    hash          CHAR(64)     NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_audit_hash (hash),
    KEY ix_audit_actor (actor_user_id, occurred_at),
    KEY ix_audit_action (action, occurred_at),
    KEY ix_audit_entity (entity_type, entity_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
