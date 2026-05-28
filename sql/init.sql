CREATE DATABASE IF NOT EXISTS community_water DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE community_water;

CREATE TABLE IF NOT EXISTS buildings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    building_name VARCHAR(50) NOT NULL COMMENT '楼栋名称',
    unit_count INT NOT NULL DEFAULT 2 COMMENT '单元数',
    floors_per_unit INT NOT NULL DEFAULT 6 COMMENT '每单元层数',
    households_per_floor INT NOT NULL DEFAULT 2 COMMENT '每层户数',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS water_meters (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    meter_no VARCHAR(50) NOT NULL UNIQUE COMMENT '水表编号',
    building_id INT NOT NULL COMMENT '楼栋ID',
    unit_no INT NOT NULL COMMENT '单元号',
    floor_no INT NOT NULL COMMENT '楼层',
    room_no VARCHAR(20) NOT NULL COMMENT '房间号',
    household_name VARCHAR(50) COMMENT '户主姓名',
    current_reading DECIMAL(10,2) DEFAULT 0 COMMENT '当前读数（吨）',
    last_reading DECIMAL(10,2) DEFAULT 0 COMMENT '上次读数（吨）',
    last_report_time DATETIME COMMENT '上次上报时间',
    is_leaking TINYINT DEFAULT 0 COMMENT '是否疑似漏水 0-否 1-是',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_building (building_id),
    INDEX idx_meter_no (meter_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS water_records (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    meter_id BIGINT NOT NULL COMMENT '水表ID',
    meter_no VARCHAR(50) NOT NULL COMMENT '水表编号',
    reading DECIMAL(10,2) NOT NULL COMMENT '读数（吨）',
    increment DECIMAL(10,2) DEFAULT 0 COMMENT '增量（吨）',
    report_time DATETIME NOT NULL COMMENT '上报时间',
    raw_data TEXT COMMENT '原始报文',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_meter_id (meter_id),
    INDEX idx_report_time (report_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS emergency_notices (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    type VARCHAR(50) NOT NULL DEFAULT 'WATER_LEAK' COMMENT '通知类型',
    level INT DEFAULT 2 COMMENT '紧急级别 1-一般 2-重要 3-紧急',
    title VARCHAR(200) NOT NULL COMMENT '通知标题',
    content TEXT COMMENT '通知内容',
    meter_no VARCHAR(50) COMMENT '关联水表编号',
    building_name VARCHAR(50) COMMENT '楼栋',
    room_no VARCHAR(20) COMMENT '房号',
    household_name VARCHAR(50) COMMENT '户主',
    data JSON COMMENT '附加数据',
    status INT DEFAULT 0 COMMENT '状态 0-未处理 1-已处理 2-已关闭',
    handled_at DATETIME COMMENT '处理时间',
    handler VARCHAR(50) COMMENT '处理人',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_type (type),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO buildings (building_name, unit_count, floors_per_unit, households_per_floor) VALUES
('1号楼', 2, 6, 2),
('2号楼', 2, 6, 2),
('3号楼', 3, 6, 2),
('4号楼', 2, 5, 2),
('5号楼', 2, 6, 2);

DELIMITER $$

DROP PROCEDURE IF EXISTS generate_water_meters$$
CREATE PROCEDURE generate_water_meters()
BEGIN
    DECLARE bld_id INT;
    DECLARE bld_name VARCHAR(50);
    DECLARE unit_cnt INT;
    DECLARE floors INT;
    DECLARE hh_per_floor INT;
    DECLARE u INT;
    DECLARE f INT;
    DECLARE r INT;
    DECLARE meter_idx INT DEFAULT 1;
    DECLARE done INT DEFAULT 0;
    DECLARE cur CURSOR FOR SELECT id, building_name, unit_count, floors_per_unit, households_per_floor FROM buildings;
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = 1;

    OPEN cur;
    read_loop: LOOP
        FETCH cur INTO bld_id, bld_name, unit_cnt, floors, hh_per_floor;
        IF done = 1 THEN LEAVE read_loop; END IF;

        SET u = 1;
        WHILE u <= unit_cnt DO
            SET f = 1;
            WHILE f <= floors DO
                SET r = 1;
                WHILE r <= hh_per_floor DO
                    INSERT INTO water_meters (meter_no, building_id, unit_no, floor_no, room_no, household_name, current_reading)
                    VALUES (
                        CONCAT('WM-', LPAD(meter_idx, 4, '0')),
                        bld_id,
                        u,
                        f,
                        CONCAT(u, LPAD(f, 2, '0'), LPAD(r, 2, '0')),
                        CONCAT('住户', meter_idx),
                        ROUND(RAND() * 100, 2)
                    );
                    SET meter_idx = meter_idx + 1;
                    SET r = r + 1;
                END WHILE;
                SET f = f + 1;
            END WHILE;
            SET u = u + 1;
        END WHILE;
    END LOOP;
    CLOSE cur;
END$$

DELIMITER ;

CALL generate_water_meters();
