package com.community.water.client;

import com.community.water.dto.EmergencyNoticeDTO;
import com.community.water.dto.WaterMeterDTO;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Component
@RequiredArgsConstructor
public class ExpressClient {

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    @Value("${express.service.url:http://localhost:3001}")
    private String expressServiceUrl;

    public List<WaterMeterDTO> getAllWaterMeters() {
        try {
            String url = expressServiceUrl + "/api/meters";
            String response = restTemplate.getForObject(url, String.class);

            JsonNode root = objectMapper.readTree(response);
            JsonNode dataNode = root.get("data");

            if (dataNode != null && dataNode.isArray()) {
                return objectMapper.readValue(
                        dataNode.toString(),
                        new TypeReference<List<WaterMeterDTO>>() {}
                );
            }

            return new ArrayList<>();
        } catch (Exception e) {
            log.error("调用Express服务失败: 获取所有水表信息", e);
            throw new RuntimeException("获取水表数据失败", e);
        }
    }

    public WaterMeterDTO getWaterMeter(String meterNo) {
        try {
            String url = expressServiceUrl + "/api/meters/" + meterNo;
            String response = restTemplate.getForObject(url, String.class);

            JsonNode root = objectMapper.readTree(response);
            JsonNode dataNode = root.get("data");

            if (dataNode != null) {
                return objectMapper.readValue(dataNode.toString(), WaterMeterDTO.class);
            }

            return null;
        } catch (Exception e) {
            log.error("调用Express服务失败: 获取水表信息 {}", meterNo, e);
            throw new RuntimeException("获取水表信息失败", e);
        }
    }

    public List<EmergencyNoticeDTO> getUnprocessedNotices() {
        try {
            String url = expressServiceUrl + "/api/notices?status=0";
            String response = restTemplate.getForObject(url, String.class);

            JsonNode root = objectMapper.readTree(response);
            JsonNode dataNode = root.get("data");

            if (dataNode != null && dataNode.isArray()) {
                return objectMapper.readValue(
                        dataNode.toString(),
                        new TypeReference<List<EmergencyNoticeDTO>>() {}
                );
            }

            return new ArrayList<>();
        } catch (Exception e) {
            log.error("调用Express服务失败: 获取未处理通知", e);
            throw new RuntimeException("获取通知失败", e);
        }
    }

    public Map<String, Object> closeValve(String meterNo, String handler) {
        try {
            String url = expressServiceUrl + "/api/meters/" + meterNo + "/close-valve";
            
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            
            Map<String, String> body = new HashMap<>();
            body.put("handler", handler);
            
            HttpEntity<Map<String, String>> request = new HttpEntity<>(body, headers);
            String response = restTemplate.postForObject(url, request, String.class);

            JsonNode root = objectMapper.readTree(response);
            Map<String, Object> result = new HashMap<>();
            result.put("code", root.get("code").asInt());
            result.put("message", root.get("message").asText());
            if (root.has("data")) {
                JsonNode dataNode = root.get("data");
                result.put("success", dataNode.get("published").asBoolean());
            }
            
            return result;
        } catch (Exception e) {
            log.error("调用Express服务失败: 关阀 {}", meterNo, e);
            throw new RuntimeException("关阀操作失败", e);
        }
    }
}
