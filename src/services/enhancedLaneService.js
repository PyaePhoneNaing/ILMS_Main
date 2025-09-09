// Enhanced lane service with 3/2/2 formation and time slot management
import laneService from "./laneService";
import apiService from "./apiService";

class EnhancedLaneService {
  constructor() {
    // 3/2/2 formation configuration
    this.laneFormation = {
      Heavy: 3, // 3 lanes maximum for Heavy vehicles
      Universal: 2, // 2 lanes maximum for Universal vehicles
      Light: 2, // 2 lanes maximum for Light vehicles
    };

    // Time slot configuration
    this.carsPerHour = 6; // 6 cars per hour (10 minutes per car)
    this.minutesPerCar = 10;
    this.workingHours = { start: 9, end: 17 }; // 9 AM to 5 PM

    // Generate time slots after workingHours is defined
    this.timeSlots = this.generateTimeSlots();
  }

  // Generate 8 time slots for office hours (9 AM - 5 PM)
  generateTimeSlots() {
    const slots = [];
    for (
      let hour = this.workingHours.start;
      hour < this.workingHours.end;
      hour++
    ) {
      slots.push({
        id: `slot-${hour}`,
        startTime: `${hour.toString().padStart(2, "0")}:00`,
        endTime: `${(hour + 1).toString().padStart(2, "0")}:00`,
        capacity: this.carsPerHour,
        slotNumber: hour - this.workingHours.start + 1,
      });
    }
    return slots;
  }

  // Static method to get time slots without instantiating the class
  static getTimeSlots() {
    const workingHours = { start: 9, end: 17 };
    const carsPerHour = 6;
    const slots = [];

    for (let hour = workingHours.start; hour < workingHours.end; hour++) {
      slots.push({
        id: `slot-${hour}`,
        startTime: `${hour.toString().padStart(2, "0")}:00`,
        endTime: `${(hour + 1).toString().padStart(2, "0")}:00`,
        capacity: carsPerHour,
        slotNumber: hour - workingHours.start + 1,
      });
    }
    return slots;
  }

  // Get available lanes following 3/2/2 formation rules
  async getAvailableLanesByFormation(vehicleType) {
    try {
      console.log(
        `🎯 Getting available lanes for ${vehicleType} using 3/2/2 formation...`
      );

      // Get all active lanes
      const lanesResponse = await laneService.getLanes();
      const allLanes = lanesResponse.data || lanesResponse;

      // Filter active lanes
      const activeLanes = allLanes.filter(
        (lane) => lane.status && lane.status.toLowerCase() === "active"
      );

      // Separate lanes by type
      const lanesByType = {
        Heavy: activeLanes.filter((lane) => lane.testType === "Heavy"),
        Universal: activeLanes.filter((lane) => lane.testType === "Universal"),
        Light: activeLanes.filter((lane) => lane.testType === "Light"),
      };

      console.log(`🎯 Current lane distribution:`, {
        Heavy: lanesByType.Heavy.length,
        Universal: lanesByType.Universal.length,
        Light: lanesByType.Light.length,
      });

      // Find compatible lanes based on vehicle type and formation rules
      let compatibleLanes = [];

      switch (vehicleType) {
        case "Heavy":
          // Heavy vehicles can use Heavy lanes first, then Universal as backup
          compatibleLanes = [
            ...lanesByType.Heavy.slice(0, this.laneFormation.Heavy),
            ...lanesByType.Universal.slice(0, this.laneFormation.Universal),
          ];
          break;

        case "Light":
          // Light vehicles can use Light lanes first, then Universal as backup
          compatibleLanes = [
            ...lanesByType.Light.slice(0, this.laneFormation.Light),
            ...lanesByType.Universal.slice(0, this.laneFormation.Universal),
          ];
          break;

        case "Universal":
        default:
          // Universal vehicles can use any lane type
          compatibleLanes = [
            ...lanesByType.Universal.slice(0, this.laneFormation.Universal),
            ...lanesByType.Heavy.slice(0, this.laneFormation.Heavy),
            ...lanesByType.Light.slice(0, this.laneFormation.Light),
          ];
          break;
      }

      // Filter lanes that have capacity
      const availableLanes = compatibleLanes.filter(
        (lane) =>
          (lane.assignedVehicles?.length || 0) < (lane.maxQueueSize || 10)
      );

      console.log(
        `🎯 Found ${availableLanes.length} available lanes for ${vehicleType}:`,
        availableLanes.map((l) => `${l.laneName} (${l.testType})`)
      );

      return availableLanes;
    } catch (error) {
      console.error("💥 Error getting available lanes by formation:", error);
      return [];
    }
  }

  // Find optimal lane and time slot assignment
  async findOptimalAssignment(
    vehicleType,
    preferredDate = null,
    preferredTime = null
  ) {
    try {
      console.log(
        `⏰ Finding optimal assignment for ${vehicleType} vehicle...`
      );

      const availableLanes = await this.getAvailableLanesByFormation(
        vehicleType
      );

      if (availableLanes.length === 0) {
        throw new Error(`No available lanes for ${vehicleType} vehicles`);
      }

      // Determine target date (today or preferred date, whichever is later)
      const today = new Date();
      const targetDate =
        preferredDate && new Date(preferredDate) > today
          ? new Date(preferredDate)
          : today;

      // Try to find assignment within 7 days
      for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
        const checkDate = new Date(targetDate);
        checkDate.setDate(checkDate.getDate() + dayOffset);
        const dateStr = checkDate.toISOString().split("T")[0];

        console.log(`📅 Checking availability for date: ${dateStr}`);

        // Try each time slot for this date
        for (const timeSlot of this.timeSlots) {
          // Skip past time slots if checking today
          if (dayOffset === 0 && this.isTimeSlotPast(timeSlot)) {
            continue;
          }

          // Try each available lane
          for (const lane of availableLanes) {
            const assignment = await this.checkLaneTimeSlotAvailability(
              lane,
              timeSlot,
              dateStr
            );

            if (assignment) {
              console.log(`✅ Found optimal assignment:`, {
                lane: lane.laneName,
                date: dateStr,
                timeSlot: timeSlot.startTime,
                queuePosition: assignment.queuePosition,
              });

              return {
                laneId: lane.id,
                laneName: lane.laneName,
                laneType: lane.testType,
                assignedDate: dateStr,
                timeSlot: timeSlot,
                queuePosition: assignment.queuePosition,
                estimatedStartTime: assignment.estimatedStartTime,
                estimatedEndTime: assignment.estimatedEndTime,
                slotIsFull: assignment.slotIsFull,
              };
            }
          }
        }
      }

      throw new Error("No available time slots found within 7 days");
    } catch (error) {
      console.error("💥 Error finding optimal assignment:", error);
      throw error;
    }
  }

  // Check if a time slot is in the past (for today's date)
  isTimeSlotPast(timeSlot) {
    const now = new Date();
    const slotTime = new Date();
    const [hour] = timeSlot.startTime.split(":");
    slotTime.setHours(parseInt(hour), 0, 0, 0);
    return slotTime < now;
  }

  // Check availability of a specific lane and time slot
  async checkLaneTimeSlotAvailability(lane, timeSlot, date) {
    try {
      // Get current assignments for this lane, date, and time slot
      const assignments = await this.getLaneAssignments(
        lane.id,
        date,
        timeSlot.id
      );
      const currentCount = assignments.length;

      console.log(
        `🔍 Lane ${lane.laneName} on ${date} ${timeSlot.startTime}: ${currentCount}/${timeSlot.capacity} assigned`
      );

      if (currentCount < timeSlot.capacity) {
        // Calculate queue position and estimated times
        const queuePosition = currentCount + 1;
        const baseStartTime = new Date(`${date}T${timeSlot.startTime}:00`);

        // Each car takes 10 minutes, so calculate estimated start time
        const minutesDelay = (queuePosition - 1) * this.minutesPerCar;
        const estimatedStartTime = new Date(
          baseStartTime.getTime() + minutesDelay * 60000
        );
        const estimatedEndTime = new Date(
          estimatedStartTime.getTime() + this.minutesPerCar * 60000
        );

        return {
          queuePosition,
          estimatedStartTime: estimatedStartTime.toISOString(),
          estimatedEndTime: estimatedEndTime.toISOString(),
          slotIsFull: queuePosition >= timeSlot.capacity,
        };
      }

      return null; // Slot is full
    } catch (error) {
      console.error("💥 Error checking lane time slot availability:", error);
      return null;
    }
  }

  // Get assignments for a specific lane, date, and time slot
  async getLaneAssignments(laneId, date, timeSlotId) {
    try {
      // This would typically query the backend for assignments
      // For now, we'll simulate with stored assignments or lane queue data

      const lane = await laneService.getLane(laneId);
      const assignedVehicles = lane.assignedVehicles || [];

      // Filter vehicles assigned to this specific date and time slot
      const slotAssignments = assignedVehicles.filter(
        (vehicle) =>
          vehicle.assignedDate === date && vehicle.timeSlotId === timeSlotId
      );

      return slotAssignments;
    } catch (error) {
      console.error("💥 Error getting lane assignments:", error);
      return [];
    }
  }

  // Assign vehicle to optimal lane and time slot
  async assignVehicleOptimal(
    vehicleData,
    preferredDate = null,
    preferredTime = null
  ) {
    try {
      console.log(`🎯 Assigning vehicle optimally:`, vehicleData);

      const vehicleType =
        vehicleData.vehicleType || vehicleData.inspectionType || "Universal";

      // Find optimal assignment
      const assignment = await this.findOptimalAssignment(
        vehicleType,
        preferredDate,
        preferredTime
      );

      // Enhance vehicle data with assignment details
      const enhancedVehicleData = {
        ...vehicleData,
        assignedDate: assignment.assignedDate,
        timeSlot: assignment.timeSlot,
        timeSlotId: assignment.timeSlot.id,
        queuePosition: assignment.queuePosition,
        estimatedStartTime: assignment.estimatedStartTime,
        estimatedEndTime: assignment.estimatedEndTime,
        assignedTime: new Date().toISOString(),
        status: "assigned",
      };

      // Assign to lane using the existing lane service
      const result = await laneService.assignVehicle(assignment.laneId, {
        vehicleData: enhancedVehicleData,
      });

      console.log(`✅ Vehicle assigned successfully:`, {
        vehicleId: vehicleData.id,
        lane: assignment.laneName,
        date: assignment.assignedDate,
        timeSlot: assignment.timeSlot.startTime,
        queuePosition: assignment.queuePosition,
      });

      return {
        success: true,
        assignment: assignment,
        vehicleData: enhancedVehicleData,
        result: result,
      };
    } catch (error) {
      console.error("💥 Error in optimal vehicle assignment:", error);
      throw error;
    }
  }

  // Get lane utilization statistics
  async getLaneUtilizationStats(date = null) {
    try {
      const targetDate = date || new Date().toISOString().split("T")[0];

      const allLanes = await laneService.getLanes();
      const lanes = allLanes.data || allLanes;

      const stats = {
        date: targetDate,
        totalLanes: lanes.length,
        activeLanes: 0,
        lanesByType: { Heavy: 0, Universal: 0, Light: 0 },
        utilization: { Heavy: [], Universal: [], Light: [] },
        totalCapacity: 0,
        totalAssigned: 0,
        capacityByTimeSlot: {},
      };

      // Initialize time slot capacity tracking
      this.timeSlots.forEach((slot) => {
        stats.capacityByTimeSlot[slot.id] = {
          capacity: 0,
          assigned: 0,
          available: 0,
        };
      });

      for (const lane of lanes) {
        if (lane.status?.toLowerCase() === "active") {
          stats.activeLanes++;
          stats.lanesByType[lane.testType] =
            (stats.lanesByType[lane.testType] || 0) + 1;

          // Calculate utilization for this lane
          const assignedCount = lane.assignedVehicles?.length || 0;
          const capacity = lane.maxQueueSize || 10;
          const utilizationRate = (assignedCount / capacity) * 100;

          stats.utilization[lane.testType].push({
            laneId: lane.id,
            laneName: lane.laneName,
            assigned: assignedCount,
            capacity: capacity,
            utilizationRate: utilizationRate,
          });

          stats.totalCapacity += capacity;
          stats.totalAssigned += assignedCount;

          // Track time slot capacity
          this.timeSlots.forEach((slot) => {
            const slotCapacity = slot.capacity;
            const slotAssigned = this.getSlotAssignedCount(
              lane,
              targetDate,
              slot.id
            );

            stats.capacityByTimeSlot[slot.id].capacity += slotCapacity;
            stats.capacityByTimeSlot[slot.id].assigned += slotAssigned;
            stats.capacityByTimeSlot[slot.id].available +=
              slotCapacity - slotAssigned;
          });
        }
      }

      stats.overallUtilizationRate =
        stats.totalCapacity > 0
          ? (stats.totalAssigned / stats.totalCapacity) * 100
          : 0;

      return stats;
    } catch (error) {
      console.error("💥 Error getting lane utilization stats:", error);
      return null;
    }
  }

  // Helper method to get assigned count for a specific time slot
  getSlotAssignedCount(lane, date, timeSlotId) {
    if (!lane.assignedVehicles) return 0;

    return lane.assignedVehicles.filter(
      (vehicle) =>
        vehicle.assignedDate === date && vehicle.timeSlotId === timeSlotId
    ).length;
  }

  // Get formation compliance status
  async getFormationCompliance() {
    try {
      const allLanes = await laneService.getLanes();
      const lanes = allLanes.data || allLanes;

      const activeLanes = lanes.filter(
        (lane) => lane.status?.toLowerCase() === "active"
      );

      const currentFormation = {
        Heavy: activeLanes.filter((lane) => lane.testType === "Heavy").length,
        Universal: activeLanes.filter((lane) => lane.testType === "Universal")
          .length,
        Light: activeLanes.filter((lane) => lane.testType === "Light").length,
      };

      const compliance = {
        current: currentFormation,
        target: this.laneFormation,
        compliant: {
          Heavy: currentFormation.Heavy <= this.laneFormation.Heavy,
          Universal: currentFormation.Universal <= this.laneFormation.Universal,
          Light: currentFormation.Light <= this.laneFormation.Light,
        },
        excess: {
          Heavy: Math.max(0, currentFormation.Heavy - this.laneFormation.Heavy),
          Universal: Math.max(
            0,
            currentFormation.Universal - this.laneFormation.Universal
          ),
          Light: Math.max(0, currentFormation.Light - this.laneFormation.Light),
        },
        shortage: {
          Heavy: Math.max(0, this.laneFormation.Heavy - currentFormation.Heavy),
          Universal: Math.max(
            0,
            this.laneFormation.Universal - currentFormation.Universal
          ),
          Light: Math.max(0, this.laneFormation.Light - currentFormation.Light),
        },
      };

      compliance.overallCompliant =
        compliance.compliant.Heavy &&
        compliance.compliant.Universal &&
        compliance.compliant.Light;

      return compliance;
    } catch (error) {
      console.error("💥 Error checking formation compliance:", error);
      return null;
    }
  }

  // Get time slots information
  getTimeSlots() {
    return this.timeSlots;
  }

  // Get lane formation configuration
  getLaneFormation() {
    return this.laneFormation;
  }
}

export default new EnhancedLaneService();
