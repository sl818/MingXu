-- v276：待办日志独立表（不进 boards.data 全量快照 / JSON 导出 / 备份）
-- 系统自动记录任务的：创建 / 修改 / 状态变更 / 完成 / 归档 / 取消归档。
-- 评论仍存 task.comments（主快照、进备份）；日志单独存这里，可随时清理、不撑大主快照。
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
