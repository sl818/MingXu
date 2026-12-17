-- 晚风Todo · 数据库结构（全新安装；共 13 张表：12 张业务/系统表 + schema_migrations 迁移记录）
-- 先在宝塔创建空数据库，再导入本文件；安装器也会自动执行它。
-- MySQL 5.7+ / 8.0，字符集 utf8mb4

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(40) NOT NULL DEFAULT '',
  is_admin TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('active', 'disabled') NOT NULL DEFAULT 'active',
  session_epoch INT UNSIGNED NOT NULL DEFAULT 0,
  ics_token VARCHAR(64) NULL DEFAULT NULL,
  push_webhook VARCHAR(255) NULL DEFAULT NULL,
  push_enabled TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_ics_token (ics_token)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS boards (
  user_id INT UNSIGNED NOT NULL,
  data LONGTEXT NOT NULL,
  rev INT UNSIGNED NOT NULL DEFAULT 1,
  updated_at BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_boards_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS board_revisions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  rev INT UNSIGNED NOT NULL,
  data LONGTEXT NOT NULL,
  reason VARCHAR(16) NOT NULL DEFAULT 'save',
  created_at BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  KEY idx_revisions_user_time (user_id, created_at),
  KEY idx_revisions_user_id (user_id, id),
  CONSTRAINT fk_revisions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS push_sent (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  slot_key VARCHAR(120) NOT NULL,
  kind VARCHAR(12) NOT NULL DEFAULT '',
  sent_at DATETIME NOT NULL,
  content TEXT NULL DEFAULT NULL,
  channel VARCHAR(16) NOT NULL DEFAULT 'wecom',
  PRIMARY KEY (id),
  UNIQUE KEY uq_push_sent_channel (user_id, slot_key, channel),
  KEY idx_push_sent_time (sent_at),
  CONSTRAINT fk_push_sent_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 历史推送记录（v216）：ok / fail / skip 三态，给人看的观测日志，不参与去重。
-- 迁移脚本：db/migrations/2026-11-28_push_log.sql
CREATE TABLE IF NOT EXISTS push_log (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  at DATETIME NOT NULL,
  channel VARCHAR(16) NOT NULL DEFAULT '',
  board VARCHAR(16) NOT NULL DEFAULT '',
  kind VARCHAR(12) NOT NULL DEFAULT '',
  slot_key VARCHAR(120) NOT NULL DEFAULT '',
  content TEXT NULL DEFAULT NULL,
  status VARCHAR(8) NOT NULL DEFAULT 'ok',
  error VARCHAR(500) NULL DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_push_log_user_time (user_id, at),
  CONSTRAINT fk_push_log_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 邮件提醒（QQ 邮箱 SMTP）：授权码只存密文，任何接口都不回显
CREATE TABLE IF NOT EXISTS user_mail_config (
  user_id INT UNSIGNED NOT NULL,
  smtp_host VARCHAR(190) NOT NULL DEFAULT 'smtp.qq.com',
  smtp_port SMALLINT UNSIGNED NOT NULL DEFAULT 465,
  smtp_secure ENUM('ssl', 'tls', 'none') NOT NULL DEFAULT 'ssl',
  smtp_user VARCHAR(190) NOT NULL DEFAULT '',
  from_email VARCHAR(190) NOT NULL DEFAULT '',
  from_name VARCHAR(80) NOT NULL DEFAULT '',
  secret_enc TEXT NULL DEFAULT NULL,
  enabled TINYINT(1) NOT NULL DEFAULT 0,
  last_error VARCHAR(500) NOT NULL DEFAULT '',
  last_test_at DATETIME NULL DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_mail_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS app_settings (
  k VARCHAR(64) NOT NULL,
  v TEXT NOT NULL,
  PRIMARY KEY (k)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS login_attempts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  ip VARCHAR(45) NOT NULL,
  email VARCHAR(190) NOT NULL,
  at DATETIME NOT NULL,
  PRIMARY KEY (id),
  KEY idx_attempts (ip, at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS register_attempts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  ip VARCHAR(45) NOT NULL,
  at DATETIME NOT NULL,
  PRIMARY KEY (id),
  KEY idx_register_attempts (ip, at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 注册邮箱验证：一次性验证码（开放注册用，不需要邀请码）
-- 只存 code 的 sha256，不存明文；10 分钟过期，用一次作废（used_at）
-- 限流在代码里做：同邮箱 60 秒一条 / 每天 10 条，同 IP 每天 20 条
-- 迁移脚本：db/migrations/2026-11-20_email_codes.sql
CREATE TABLE IF NOT EXISTS email_codes (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(190) NOT NULL,
  purpose VARCHAR(16) NOT NULL DEFAULT 'register',
  code_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL DEFAULT NULL,
  ip VARCHAR(45) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_code_email (email, purpose),
  KEY idx_code_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 站点邮件：找回密码的重置令牌
-- 只存 token 的 sha256，不存明文；30 分钟过期，用一次即作废（used_at）
-- 同一邮箱 5 分钟内只能申请一次（在代码里限流，不靠这张表）
-- 迁移脚本：db/migrations/2026-11-20_password_reset.sql
CREATE TABLE IF NOT EXISTS password_resets (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_reset_token (token_hash),
  KEY idx_reset_user (user_id),
  CONSTRAINT fk_reset_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- v276：待办日志独立表（不进 boards.data 主快照 / JSON 导出 / 备份）
CREATE TABLE IF NOT EXISTS task_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  task_id VARCHAR(64) NOT NULL,
  type VARCHAR(16) NOT NULL DEFAULT '',
  from_status VARCHAR(16) NOT NULL DEFAULT '',
  to_status VARCHAR(16) NOT NULL DEFAULT '',
  at BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  KEY idx_task_logs_user_task (user_id, task_id, at),
  CONSTRAINT fk_task_logs_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 迁移记录（tools/migrate.php 维护）：基线行 version=0000_baseline / filename=__baseline__ / source=baseline；增量行 source=migration
CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(64) NOT NULL,
  filename VARCHAR(190) NOT NULL,
  checksum CHAR(64) NOT NULL,
  source VARCHAR(16) NOT NULL DEFAULT 'migration',
  applied_at DATETIME NOT NULL,
  exec_ms INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (filename),
  KEY idx_schema_migrations_version (version)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
