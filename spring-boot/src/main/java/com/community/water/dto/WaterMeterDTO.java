package com.community.water.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class WaterMeterDTO {
    private Long id;
    private String meterNo;
    private Integer buildingId;
    private String buildingName;
    private Integer unitNo;
    private Integer floorNo;
    private String roomNo;
    private String householdName;
    private BigDecimal currentReading;
    private BigDecimal lastReading;
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime lastReportTime;
    private Boolean isLeaking;
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime updatedAt;
}
