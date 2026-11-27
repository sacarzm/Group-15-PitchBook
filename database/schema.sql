CREATE DATABASE IF NOT EXISTS school_pitch_booking
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE school_pitch_booking;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('user','admin') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pitches (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  description VARCHAR(500),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  pitch_id INT NOT NULL,
  booking_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  team_name VARCHAR(150) NOT NULL,
  status ENUM('pending','confirmed','cancelled','rejected') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_booking_user FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_booking_pitch FOREIGN KEY(pitch_id) REFERENCES pitches(id),
  CONSTRAINT chk_booking_times CHECK(end_time > start_time),
  INDEX idx_pitch_date_times(pitch_id,booking_date,start_time,end_time,status)
);

INSERT IGNORE INTO pitches(name,description) VALUES
('Main Football Pitch','Main school football pitch'),
('Training Field','Training and practice field'),
('Multi-purpose Court','Shared outdoor sports court');
