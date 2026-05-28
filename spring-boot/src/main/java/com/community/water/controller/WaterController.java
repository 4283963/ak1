package com.community.water.controller;

import com.community.water.dto.ApiResponse;
import com.community.water.service.WaterService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/water")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class WaterController {

    private final WaterService waterService;

    @GetMapping("/status")
    public ApiResponse<Map<String, Object>> getWaterStatus() {
        Map<String, Object> data = waterService.getAllWaterStatus();
        return ApiResponse.success(data);
    }

    @GetMapping("/leaking")
    public ApiResponse<?> getLeakingMeters() {
        return ApiResponse.success(waterService.getLeakingMeters());
    }

    @GetMapping("/notices")
    public ApiResponse<?> getUnprocessedNotices() {
        return ApiResponse.success(waterService.getUnprocessedNotices());
    }

    @PostMapping("/meters/{meterNo}/close-valve")
    public ApiResponse<?> closeValve(@PathVariable String meterNo, @RequestBody(required = false) Map<String, String> body) {
        String handler = body != null ? body.get("handler") : "admin";
        Map<String, Object> result = waterService.closeValve(meterNo, handler);
        int code = (int) result.getOrDefault("code", 500);
        if (code == 200) {
            return ApiResponse.success(result);
        }
        return ApiResponse.error(code, (String) result.getOrDefault("message", "操作失败"));
    }
}
