package com.community.water.service;

import com.community.water.client.ExpressClient;
import com.community.water.dto.EmergencyNoticeDTO;
import com.community.water.dto.WaterMeterDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class WaterService {

    private final ExpressClient expressClient;

    public Map<String, Object> getAllWaterStatus() {
        List<WaterMeterDTO> meters = expressClient.getAllWaterMeters();

        List<WaterMeterDTO> sortedMeters = meters.stream()
                .sorted(Comparator.comparing(WaterMeterDTO::getBuildingId)
                        .thenComparing(WaterMeterDTO::getUnitNo)
                        .thenComparing(WaterMeterDTO::getFloorNo)
                        .thenComparing(WaterMeterDTO::getRoomNo))
                .collect(Collectors.toList());

        long totalMeters = meters.size();
        long leakingCount = meters.stream().filter(m -> Boolean.TRUE.equals(m.getIsLeaking())).count();
        long onlineCount = meters.stream()
                .filter(m -> m.getLastReportTime() != null)
                .count();

        Map<String, List<WaterMeterDTO>> byBuilding = sortedMeters.stream()
                .collect(Collectors.groupingBy(
                        WaterMeterDTO::getBuildingName,
                        () -> new HashMap<>(),
                        Collectors.toList()
                ));

        Map<String, Object> result = new HashMap<>();
        result.put("meters", sortedMeters);
        result.put("byBuilding", byBuilding);
        result.put("statistics", Map.of(
                "total", totalMeters,
                "leaking", leakingCount,
                "online", onlineCount,
                "offline", totalMeters - onlineCount
        ));

        return result;
    }

    public List<WaterMeterDTO> getLeakingMeters() {
        return expressClient.getAllWaterMeters().stream()
                .filter(WaterMeterDTO::getIsLeaking)
                .collect(Collectors.toList());
    }

    public List<EmergencyNoticeDTO> getUnprocessedNotices() {
        return expressClient.getUnprocessedNotices();
    }

    public Map<String, Object> closeValve(String meterNo, String handler) {
        log.info("执行关阀操作: 水表={}, 操作人={}", meterNo, handler);
        return expressClient.closeValve(meterNo, handler);
    }
}
