package com.ringmatch.repository;

import com.ringmatch.model.Bout;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface BoutRepository extends JpaRepository<Bout, Long> {
    List<Bout> findByEventIdOrderByBoutOrderAsc(Long eventId);

    long countByEventId(Long eventId);

    @Query("""
            select count(b) > 0 from Bout b
            where b.event.id = :eventId and (b.redCorner.id = :boxerId or b.blueCorner.id = :boxerId)
            """)
    boolean boxerHasBoutInEvent(@Param("eventId") Long eventId, @Param("boxerId") Long boxerId);

    @Query("""
            select count(b) > 0 from Bout b
            where (b.redCorner.id = :boxerId or b.blueCorner.id = :boxerId)
              and b.result = com.ringmatch.model.Enums.BoutResult.PENDING
            """)
    boolean boxerHasPendingBouts(@Param("boxerId") Long boxerId);

    @Query("select coalesce(max(b.boutOrder), 0) from Bout b where b.event.id = :eventId")
    int maxOrder(@Param("eventId") Long eventId);

    boolean existsByWeightCategoryId(Long weightCategoryId);
}
