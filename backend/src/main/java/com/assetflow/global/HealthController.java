package com.assetflow.global;
import javax.sql.DataSource;
import java.sql.SQLException;
import java.util.Map;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
@RestController
public class HealthController {
    private final DataSource dataSource;
    public HealthController(DataSource dataSource) { this.dataSource = dataSource; }
    @GetMapping("/api/v1/health")
    public ResponseEntity<Map<String, String>> health() {
        try (var connection = dataSource.getConnection()) {
            return connection.isValid(2) ? ResponseEntity.ok(Map.of("status", "UP")) : ResponseEntity.status(503).body(Map.of("status", "DOWN"));
        } catch (SQLException exception) { return ResponseEntity.status(503).body(Map.of("status", "DOWN")); }
    }
}
