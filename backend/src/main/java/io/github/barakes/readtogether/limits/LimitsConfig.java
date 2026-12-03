package io.github.barakes.readtogether.limits;

import java.time.Clock;
import java.time.Duration;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.Scheduled;

/** How much one address may try: enough for a family, far too little to guess passwords. */
@Configuration
public class LimitsConfig {

    private final AttemptLimiter signIns;
    private final AttemptLimiter signUps;
    private final AttemptLimiter practices;

    public LimitsConfig(Clock clock) {
        this.signIns = new AttemptLimiter(10, Duration.ofMinutes(15), clock);
        this.signUps = new AttemptLimiter(5, Duration.ofHours(1), clock);
        this.practices = new AttemptLimiter(200, Duration.ofHours(1), clock);
    }

    /** Failed sign-ins only: a parent who signs in right isn't counted. */
    @Bean
    public AttemptLimiter signInLimiter() {
        return signIns;
    }

    @Bean
    public AttemptLimiter signUpLimiter() {
        return signUps;
    }

    @Bean
    public AttemptLimiter practiceLimiter() {
        return practices;
    }

    @Scheduled(fixedRate = 15 * 60 * 1000)
    public void forgetOld() {
        signIns.forgetOld();
        signUps.forgetOld();
        practices.forgetOld();
    }
}
