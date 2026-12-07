-- Jalankan lewat phpMyAdmin: tab "Import" atau tab "SQL"
CREATE DATABASE IF NOT EXISTS todo_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE todo_db;

CREATE TABLE IF NOT EXISTS tasks (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  title       VARCHAR(150) NOT NULL,
  description TEXT NULL,
  priority    ENUM('rendah','sedang','tinggi') NOT NULL DEFAULT 'sedang',
  due_date    DATE NULL,
  is_done     TINYINT(1) NOT NULL DEFAULT 0,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO tasks (title, description, priority, due_date) VALUES
('Kerjakan tugas BPMN', 'Buat diagram As-Is dan To-Be di Draw.io', 'tinggi', CURDATE() + INTERVAL 3 DAY),
('Baca materi pertemuan berikutnya', NULL, 'rendah', NULL);