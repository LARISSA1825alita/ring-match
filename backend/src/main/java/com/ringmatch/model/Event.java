package com.ringmatch.model;

import com.ringmatch.model.Enums.EventStatus;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "events")
@Getter @Setter @NoArgsConstructor
public class Event {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private CoachProfile organizer;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(length = 2000)
    private String description;

    @Column(nullable = false)
    private LocalDateTime eventDate;

    /** Último día (inclusivo) para postularse. */
    @Column(nullable = false)
    private LocalDate applicationDeadline;

    @Column(nullable = false, length = 200)
    private String venue;

    @ManyToOne(fetch = FetchType.LAZY)
    private Municipality municipality;

    @ManyToOne(fetch = FetchType.LAZY)
    private Commission commission;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EventStatus status = EventStatus.DRAFT;

    @CreationTimestamp
    private LocalDateTime createdAt;
}
