package com.assetflow.diagnostics;

import com.assetflow.diagnostics.repository.ReportRepository;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

@Configuration
@EnableScheduling
public class ReportRetention {
    private final ReportRepository repository;
    public ReportRetention(ReportRepository repository) { this.repository = repository; }
    @Scheduled(initialDelay = 60000, fixedDelay = 3600000)
    public void purge() { repository.purge(); }
}
