// Deterministic Chaos Mode fallback advice (offline / no-API-key mode).

export function getFallbackChaosAdvice(scenarioType) {
  if (scenarioType === 'missed_flight') {
    return {
      situation: 'You missed your scheduled flight departure.',
      actionableAdvice: [
        "Immediately locate the airline's customer service counter inside the terminal.",
        "Request 'Flat Tire' or 'Gate No-Show' standby assistance—most airlines offer rebooking on the next available flight for a nominal fee rather than buying a full new ticket.",
        'Check the available alternatives listed below to pick the earliest or cheapest next flight in the next 24 hours.',
        'If you had already checked baggage, inform the airline counter so they can retrieve or transfer your luggage.',
      ],
      rightsAndCompensation:
        'Under DGCA regulations, missing a flight due to personal delay does not warrant full refund, but taxes and fuel surcharges are refundable, and rebooking fee waivers are at airline discretion.',
    };
  }

  if (scenarioType === 'delayed_flight') {
    return {
      situation: 'Your flight has been delayed by 45 minutes due to air traffic / operational reasons.',
      actionableAdvice: [
        'If 45 minutes is manageable, keeping your current flight is usually best as your baggage is already routed.',
        'Take advantage of terminal cafes, seating with charging ports, or complimentary airport lounge access.',
        'If you have a tight connecting flight, alert the gate agent immediately so they can arrange priority transit.',
      ],
      rightsAndCompensation:
        'For delays under 2 hours, airlines are not legally required to provide meals, but will announce updated boarding times at 15-minute intervals.',
    };
  }

  return {
    situation: 'Your flight schedule or seat assignment has encountered an operational adjustment.',
    actionableAdvice: [
      'Review the automated alternatives on FlyEasy.',
      'Select an alternative seat or alternative departure flight with 1 click.',
      'Save your updated digital boarding pass immediately.',
    ],
    rightsAndCompensation:
      'Airlines must provide alternative seating in the same or higher class at zero extra charge when operational aircraft changes occur.',
  };
}
