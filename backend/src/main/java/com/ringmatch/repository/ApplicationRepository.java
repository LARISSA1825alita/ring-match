package com.ringmatch.repository;

import com.ringmatch.model.Application;
import com.ringmatch.model.Enums.ApplicationStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ApplicationRepository extends JpaRepository<Application, Long> {
    boolean existsByEventIdAndBoxerId(Long eventId, Long boxerId);

    Optional<Application> findByEventIdAndBoxerId(Long eventId, Long boxerId);

    List<Application> findByEventIdOrderByAppliedAtAsc(Long eventId);

    List<Application> findByEventIdAndStatus(Long eventId, ApplicationStatus status);

    List<Application> findByBoxerIdOrderByAppliedAtDesc(Long boxerId);

    List<Application> findByBoxerCoachIdOrderByAppliedAtDesc(Long coachId);

    long countByEventId(Long eventId);
}
