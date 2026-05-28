package com.community.water.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class EmergencyNoticeDTO {
    private Long id;
    private String type;
    private Integer level;
    private String title;
    private String content;
    private String meterNo;
    private String buildingName;
    private String roomNo;
    private String householdName;
    private String data;
    private Integer status;
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime handledAt;
    private String handler;
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime createdAt;
}
