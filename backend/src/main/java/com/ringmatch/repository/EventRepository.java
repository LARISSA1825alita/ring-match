package com.ringmatch.repository;

import com.ringmatch.model.Enums.EventStatus;
import com.ringmatch.model.Event;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface EventRepository extends JpaRepository<Event, Long> {
    List<Event> findByOrganizerIdOrderByEventDateDesc(Long organizerId);

    long countByStatus(EventStatus status);

    boolean existsByCommissionId(Long commissionId);

    boolean existsByMunicipalityId(Long municipalityId);

    @Query("""
            select e from Event e
            left join e.municipality m
            left join m.state s
            where e.status in :statuses
              and (:stateId is null or s.id = :stateId)
              and (:q is null or lower(concat(e.name, ' ', e.venue)) like lower(concat('%', :q, '%')))
            order by e.eventDate asc
            """)
    Page<Event> searchPublic(@Param("statuses") Collection<EventStatus> statuses,
                             @Param("stateId") Long stateId,
                             @Param("q") String q,
                             Pageable pageable);
}
