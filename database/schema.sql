-- BantayBarangay database (MySQL 8). Run this file once to create the tables.
-- WARNING: it drops and recreates every table, so any existing data is erased.
-- Run it with:   mysql -u root -p < database/schema.sql

CREATE DATABASE IF NOT EXISTS bantaybarangay
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bantaybarangay;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS role_permissions, permissions, emergency_contacts, contact_categories,
  broadcasts, alert_updates, alert_levels, evacuation_centers, hazard_zones,
  incident_status_history, incidents, incident_statuses, hazard_types,
  responders, users, roles;
SET FOREIGN_KEY_CHECKS = 1;

-- BR-01: four roles, one per user
CREATE TABLE roles (
  role_id    INT PRIMARY KEY AUTO_INCREMENT,
  role_name  VARCHAR(20) NOT NULL UNIQUE
);

-- BR-03: permissions and which role has which
CREATE TABLE permissions (
  permission_id   INT PRIMARY KEY AUTO_INCREMENT,
  permission_key  VARCHAR(40) NOT NULL UNIQUE,
  label           VARCHAR(80) NOT NULL
);

CREATE TABLE role_permissions (
  role_id        INT NOT NULL,
  permission_id  INT NOT NULL,
  PRIMARY KEY (role_id, permission_id),
  FOREIGN KEY (role_id) REFERENCES roles(role_id) ON DELETE CASCADE,
  FOREIGN KEY (permission_id) REFERENCES permissions(permission_id) ON DELETE CASCADE
);

-- BR-01, 02, 04: accounts (passwords are stored hashed, never as plain text)
CREATE TABLE users (
  user_id        INT PRIMARY KEY AUTO_INCREMENT,
  role_id        INT NOT NULL,
  full_name      VARCHAR(100) NOT NULL,
  email          VARCHAR(120) NOT NULL UNIQUE,
  password_hash  VARCHAR(255) NOT NULL,
  created_at     DATETIME NOT NULL,
  FOREIGN KEY (role_id) REFERENCES roles(role_id)
);

-- BR-05, 16 to 21: responder profiles and positions
CREATE TABLE responders (
  responder_id      INT PRIMARY KEY AUTO_INCREMENT,
  user_id           INT NULL UNIQUE,
  name              VARCHAR(80) NOT NULL,
  unit_type         ENUM('Rescue','Medical','Fire','Patrol') NOT NULL,
  is_available      TINYINT(1) NOT NULL DEFAULT 1,
  home_latitude     DECIMAL(9,6) NOT NULL,
  home_longitude    DECIMAL(9,6) NOT NULL,
  last_latitude     DECIMAL(9,6) NOT NULL,
  last_longitude    DECIMAL(9,6) NOT NULL,
  last_location_at  DATETIME NULL,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL
);

-- BR-07, 22: the six hazard categories
CREATE TABLE hazard_types (
  hazard_type_id  INT PRIMARY KEY AUTO_INCREMENT,
  name            VARCHAR(30) NOT NULL UNIQUE
);

-- BR-12: the six statuses, in order
CREATE TABLE incident_statuses (
  status_id   INT PRIMARY KEY AUTO_INCREMENT,
  name        VARCHAR(20) NOT NULL UNIQUE,
  sort_order  INT NOT NULL
);

-- BR-06 to 11, 14, 16: hazard reports
CREATE TABLE incidents (
  incident_id            INT PRIMARY KEY AUTO_INCREMENT,
  reference_no           VARCHAR(15) NULL UNIQUE,
  reported_by            INT NOT NULL,
  hazard_type_id         INT NOT NULL,
  description            TEXT NOT NULL,
  urgency                ENUM('Low','Medium','High','Critical') NOT NULL DEFAULT 'Medium',
  latitude               DECIMAL(9,6) NOT NULL,
  longitude              DECIMAL(9,6) NOT NULL,
  location_note          VARCHAR(150) NULL,
  photo_path             VARCHAR(255) NULL,
  current_status_id      INT NOT NULL,
  assigned_responder_id  INT NULL,
  created_at             DATETIME NOT NULL,
  updated_at             DATETIME NOT NULL,
  FOREIGN KEY (reported_by) REFERENCES users(user_id),
  FOREIGN KEY (hazard_type_id) REFERENCES hazard_types(hazard_type_id),
  FOREIGN KEY (current_status_id) REFERENCES incident_statuses(status_id),
  FOREIGN KEY (assigned_responder_id) REFERENCES responders(responder_id) ON DELETE SET NULL,
  INDEX idx_incidents_reporter (reported_by),
  INDEX idx_incidents_responder (assigned_responder_id),
  INDEX idx_incidents_status (current_status_id)
);

-- BR-18: every status change, with its time (feeds the timeline)
CREATE TABLE incident_status_history (
  history_id   INT PRIMARY KEY AUTO_INCREMENT,
  incident_id  INT NOT NULL,
  status_id    INT NOT NULL,
  changed_by   INT NULL,
  changed_at   DATETIME NOT NULL,
  FOREIGN KEY (incident_id) REFERENCES incidents(incident_id) ON DELETE CASCADE,
  FOREIGN KEY (status_id) REFERENCES incident_statuses(status_id),
  FOREIGN KEY (changed_by) REFERENCES users(user_id) ON DELETE SET NULL,
  INDEX idx_history_incident (incident_id)
);

-- BR-22: colored hazard areas on the map
CREATE TABLE hazard_zones (
  zone_id           INT PRIMARY KEY AUTO_INCREMENT,
  name              VARCHAR(80) NOT NULL,
  hazard_type_id    INT NOT NULL,
  severity          ENUM('Low','Medium','High') NOT NULL,
  center_latitude   DECIMAL(9,6) NOT NULL,
  center_longitude  DECIMAL(9,6) NOT NULL,
  radius_m          INT NOT NULL,
  FOREIGN KEY (hazard_type_id) REFERENCES hazard_types(hazard_type_id)
);

-- BR-23 to 25: evacuation centers (status is calculated from occupancy and capacity)
CREATE TABLE evacuation_centers (
  center_id   INT PRIMARY KEY AUTO_INCREMENT,
  name        VARCHAR(100) NOT NULL,
  address     VARCHAR(150) NOT NULL,
  latitude    DECIMAL(9,6) NOT NULL,
  longitude   DECIMAL(9,6) NOT NULL,
  capacity    INT NOT NULL,
  occupancy   INT NOT NULL DEFAULT 0,
  updated_at  DATETIME NOT NULL,
  CONSTRAINT chk_capacity CHECK (capacity >= 1),
  CONSTRAINT chk_occupancy CHECK (occupancy >= 0 AND occupancy <= capacity)
);

-- BR-27: the four alert levels
CREATE TABLE alert_levels (
  level_id     INT PRIMARY KEY AUTO_INCREMENT,
  code         VARCHAR(10) NOT NULL UNIQUE,
  title        VARCHAR(60) NOT NULL,
  action_text  VARCHAR(200) NOT NULL,
  color_hex    CHAR(7) NOT NULL
);

-- BR-27, 28: each change of the alert level (the newest row is the current alert)
CREATE TABLE alert_updates (
  alert_id   INT PRIMARY KEY AUTO_INCREMENT,
  level_id   INT NOT NULL,
  note       VARCHAR(255) NULL,
  issued_by  INT NOT NULL,
  issued_at  DATETIME NOT NULL,
  FOREIGN KEY (level_id) REFERENCES alert_levels(level_id),
  FOREIGN KEY (issued_by) REFERENCES users(user_id)
);

-- BR-29, 30: emergency announcements
CREATE TABLE broadcasts (
  broadcast_id  INT PRIMARY KEY AUTO_INCREMENT,
  level_id      INT NOT NULL,
  title         VARCHAR(120) NOT NULL,
  message       TEXT NOT NULL,
  author_id     INT NOT NULL,
  created_at    DATETIME NOT NULL,
  FOREIGN KEY (level_id) REFERENCES alert_levels(level_id),
  FOREIGN KEY (author_id) REFERENCES users(user_id)
);

-- BR-31: emergency contacts directory (icon and sort_order are for display only)
CREATE TABLE contact_categories (
  category_id  INT PRIMARY KEY AUTO_INCREMENT,
  name         VARCHAR(40) NOT NULL UNIQUE,
  icon         VARCHAR(30) NOT NULL,
  sort_order   INT NOT NULL
);

CREATE TABLE emergency_contacts (
  contact_id   INT PRIMARY KEY AUTO_INCREMENT,
  category_id  INT NOT NULL,
  name         VARCHAR(100) NOT NULL,
  role_title   VARCHAR(100) NOT NULL,
  phone        VARCHAR(30) NOT NULL,
  is_hotline   TINYINT(1) NOT NULL DEFAULT 0,
  FOREIGN KEY (category_id) REFERENCES contact_categories(category_id)
);
