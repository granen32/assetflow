package com.assetflow.transaction.controller;
import com.assetflow.transaction.service.SummaryService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api/v1/summary")
public class SummaryController {
    private final SummaryService service;
    public SummaryController(SummaryService service) { this.service = service; }
    @GetMapping("/monthly")
    public SummaryService.MonthlySummary monthly(@AuthenticationPrincipal Jwt jwt, @RequestParam String month) {
        return service.monthly(Long.valueOf(jwt.getSubject()), month);
    }

    @GetMapping("/trend")
    public SummaryService.Trend trend(@AuthenticationPrincipal Jwt jwt, @RequestParam String month) {
        return service.trend(Long.valueOf(jwt.getSubject()), month);
    }
}
