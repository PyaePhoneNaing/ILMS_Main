// Enhanced booking and registration service with approval workflow
import apiService from "./apiService";
import laneService from "./laneService";

class BookingRegistrationService {
  constructor() {
    this.timeSlots = this.generateTimeSlots(); // 8 slots from 9AM to 5PM
    this.laneFormation = {
      Heavy: 3, // 3 lanes for Heavy vehicles
      Universal: 2, // 2 lanes for Universal vehicles
      Light: 2, // 2 lanes for Light vehicles
    };
    this.carsPerHour = 6; // 6 cars per hour (10 mins per car)
  }

  // Generate 8 time slots for a day (9AM - 5PM)
  generateTimeSlots() {
    const slots = [];
    for (let hour = 9; hour < 17; hour++) {
      slots.push({
        id: `slot-${hour}`,
        startTime: `${hour.toString().padStart(2, "0")}:00`,
        endTime: `${(hour + 1).toString().padStart(2, "0")}:00`,
        capacity: this.carsPerHour,
        assigned: 0,
      });
    }
    return slots;
  }

  // Check if a booking has a corresponding registration
  async validateBookingForRegistration(bookingId) {
    try {
      console.log(`🔍 Validating booking ${bookingId} for registration...`);

      // Get booking details
      const booking = await apiService.get(`/bookings/${bookingId}`);
      if (!booking) {
        throw new Error("Booking not found");
      }

      // Check if registration already exists
      const registrations = await apiService.get(
        `/registrations?bookingId=${bookingId}`
      );

      return {
        valid: true,
        booking: booking,
        hasExistingRegistration: registrations && registrations.length > 0,
        existingRegistration:
          registrations && registrations.length > 0 ? registrations[0] : null,
      };
    } catch (error) {
      console.error("💥 Error validating booking for registration:", error);
      return { valid: false, error: error.message };
    }
  }

  // Create registration from booking (only if booking exists)
  async createRegistrationFromBooking(bookingId, additionalData = {}) {
    try {
      console.log(`📝 Creating registration from booking ${bookingId}...`);

      // Validate booking first
      const validation = await this.validateBookingForRegistration(bookingId);
      if (!validation.valid) {
        throw new Error(`Invalid booking: ${validation.error}`);
      }

      if (validation.hasExistingRegistration) {
        throw new Error("Registration already exists for this booking");
      }

      const booking = validation.booking;

      // Debug: Log what additionalData we received
      console.log(
        "🔍 additionalData received:",
        JSON.stringify(additionalData, null, 2)
      );

      // Try to get current user to use their ID for createdBy
      let currentUser = null;
      try {
        // Try to get current user profile
        const userProfile = await apiService.get("/auth/profile");
        currentUser = userProfile;
        console.log("🔍 Current user profile:", currentUser);
        console.log("🔍 User profile keys:", Object.keys(currentUser || {}));
        console.log(
          "🔍 Full user profile structure:",
          JSON.stringify(currentUser, null, 2)
        );
        console.log("🔍 User ID candidates:", {
          _id: currentUser?._id,
          id: currentUser?.id,
          "user._id": currentUser?.user?._id,
          "user.id": currentUser?.user?.id,
        });
      } catch (userError) {
        console.log("🔍 Could not fetch user profile:", userError.message);
      }

      // Debug: Try to get existing registrations to see valid status values
      try {
        const existingRegs = await apiService.get("/registrations?limit=1");
        console.log(
          "🔍 Sample existing registration for reference:",
          JSON.stringify(existingRegs, null, 2)
        );
      } catch (debugError) {
        console.log(
          "🔍 Could not fetch existing registrations for debug:",
          debugError.message
        );
      }

      // Create registration data from booking with all required fields
      const baseRegistrationNumber =
        booking.vehicleDetails?.plateNumber ||
        booking.vehicleDetails?.registrationNumber ||
        booking.plateNumber ||
        booking.vehicleRegistration ||
        "UNKNOWN";

      // Make registration number unique by adding timestamp if needed
      const timestamp = Date.now().toString().slice(-6);
      const uniqueRegistrationNumber = `${baseRegistrationNumber}-${timestamp}`;

      const registrationData = {
        bookingId: bookingId,
        registrationNumber: uniqueRegistrationNumber,
        registrationDate: new Date().toISOString().split("T")[0],
        registrationTime: new Date().toISOString(),
        vehicleDetails: {
          plateNumber:
            booking.vehicleDetails?.plateNumber ||
            booking.vehicleDetails?.registrationNumber ||
            booking.plateNumber ||
            booking.vehicleRegistration ||
            "UNKNOWN",
          chassisNumber:
            booking.vehicleDetails?.chassisNumber ||
            booking.chassisNumber ||
            "N/A",
          make: booking.vehicleDetails?.make || booking.make || "Unknown",
          model: booking.vehicleDetails?.model || booking.model || "Unknown",
          year:
            booking.vehicleDetails?.year ||
            booking.year ||
            new Date().getFullYear(),
          vehicleType:
            booking.vehicleDetails?.vehicleType ||
            booking.testType ||
            booking.vehicleType ||
            booking.inspectionType ||
            "Universal",
          usageType:
            booking.vehicleDetails?.usageType || booking.usageType || "Private",
        },
        ownerDetails: {
          name:
            booking.ownerDetails?.name ||
            booking.ownerDetails?.ownerName ||
            booking.customerName ||
            booking.customer ||
            booking.applicantName ||
            "Unknown",
          phone:
            booking.ownerDetails?.phone ||
            booking.ownerDetails?.contactNumber ||
            booking.customerPhone ||
            booking.phone ||
            "N/A",
        },
        inspectionTypes: booking.inspectionTypes ||
          booking.testTypes || [
            booking.testType || booking.inspectionType || "Visual",
          ],
        preferredDate:
          booking.bookingDate ||
          booking.appointmentDate ||
          booking.date ||
          new Date().toISOString().split("T")[0],
        preferredTime:
          booking.bookingTime ||
          booking.appointmentTime ||
          booking.time ||
          "09:00",
        status: "Registered", // Use the correct enum value from existing data
        priority:
          typeof booking.priority === "number"
            ? booking.priority
            : booking.priority === "high"
            ? 3
            : booking.priority === "low"
            ? 1
            : 2,
        createdAt: new Date().toISOString(),
        submittedBy: additionalData.submittedBy || "system",
        ...additionalData,
        // Set createdBy - use the correct user ID from the profile structure
        ...(currentUser?.user?._id ? { createdBy: currentUser.user._id } : {}),
      };

      // Debug: Log the registration data being sent
      console.log(
        "🔍 Sending registration data to API:",
        JSON.stringify(registrationData, null, 2)
      );
      console.log(
        "🔍 CreatedBy field specifically:",
        registrationData.createdBy
      );
      console.log(
        "🔍 CreatedBy field type:",
        typeof registrationData.createdBy
      );
      console.log(
        "🔍 CreatedBy field length:",
        registrationData.createdBy?.length
      );

      const result = await apiService.post("/registrations", registrationData);
      console.log("✅ Registration created from booking:", result);

      // Update booking status to "registered" so it doesn't appear in pending list
      try {
        await apiService.put(`/bookings/${bookingId}`, {
          status: "registered",
          registrationId: result?.registration?.id || result?.registration?._id,
          registeredAt: new Date().toISOString(),
        });
        console.log("✅ Booking status updated to 'registered'");
      } catch (bookingUpdateError) {
        console.warn("⚠️ Failed to update booking status:", bookingUpdateError);
        // Don't fail the whole process if booking update fails
      }

      // After creating registration, immediately try to assign to lane based on vehicle type
      const registrationId =
        result?.registration?.id ||
        result?.registration?._id ||
        result?.id ||
        result?._id;

      // TEMPORARILY DISABLED - Auto-assignment causes rate limiting cascade
      // TODO: Re-enable after fixing rate limiting and lane data issues
      console.log(
        "⏸️ Auto-assignment temporarily disabled to prevent rate limiting"
      );

      if (false && registrationId) {
        console.log("🔍 Registration ID extracted:", registrationId);
        console.log(
          `🎯 Auto-assigning registration ${registrationId} to lane based on vehicle type: ${registrationData.vehicleDetails.vehicleType}...`
        );

        try {
          // Check if lanes are available before attempting assignment
          const availableLanes = await this.getAvailableLanesByType(
            registrationData.vehicleDetails.vehicleType
          );

          if (availableLanes.length === 0) {
            console.warn(
              "⚠️ No available lanes found for auto-assignment. Registration created but not assigned."
            );
          } else {
            // Create registration object for auto-assignment
            const registrationForAssignment = {
              id: registrationId,
              vehicleRegistration: uniqueRegistrationNumber,
              customerName: registrationData.ownerDetails.name,
              vehicleType: registrationData.vehicleDetails.vehicleType,
              inspectionTypes: registrationData.inspectionTypes,
            };
            await this.autoAssignToLane(registrationForAssignment);
            console.log("✅ Registration auto-assigned to lane successfully");
          }
        } catch (assignError) {
          console.warn(
            "⚠️ Registration created but auto-assignment failed:",
            assignError
          );
          // Don't throw error here - registration was created successfully
        }
      }

      return { success: true, data: result };
    } catch (error) {
      console.error("💥 Error creating registration from booking:", error);
      throw error;
    }
  }

  // Approve registration and trigger lane assignment
  async approveRegistration(registrationId, approvedBy) {
    try {
      console.log(`✅ Approving registration ${registrationId}...`);

      // Get registration details
      const registration = await apiService.get(
        `/registrations/${registrationId}`
      );
      if (!registration) {
        throw new Error("Registration not found");
      }

      if (registration.status !== "pending_approval") {
        throw new Error(
          `Cannot approve registration with status: ${registration.status}`
        );
      }

      // Update registration status
      const updateData = {
        status: "approved",
        approvedBy: approvedBy,
        approvedAt: new Date().toISOString(),
        approvalNotes: "Registration approved for lane assignment",
      };

      await apiService.put(`/registrations/${registrationId}`, updateData);

      // Trigger automatic lane assignment
      const assignmentResult = await this.autoAssignToLane(registration);

      console.log("✅ Registration approved and assigned:", assignmentResult);
      return { success: true, data: assignmentResult };
    } catch (error) {
      console.error("💥 Error approving registration:", error);
      throw error;
    }
  }

  // Reject registration
  async rejectRegistration(registrationId, rejectedBy, reason = "") {
    try {
      console.log(`❌ Rejecting registration ${registrationId}...`);

      const updateData = {
        status: "rejected",
        rejectedBy: rejectedBy,
        rejectedAt: new Date().toISOString(),
        rejectionReason: reason,
      };

      const result = await apiService.put(
        `/registrations/${registrationId}`,
        updateData
      );
      console.log("❌ Registration rejected:", result);

      return { success: true, data: result };
    } catch (error) {
      console.error("💥 Error rejecting registration:", error);
      throw error;
    }
  }

  // Auto-assign approved registration to available lane using 3/2/2 formation
  async autoAssignToLane(registration) {
    try {
      console.log(
        `🎯 Auto-assigning registration ${registration.id} to lane...`
      );

      // Determine vehicle type from registration data (prioritize vehicleDetails)
      const vehicleType =
        registration.vehicleDetails?.vehicleType ||
        registration.vehicleType ||
        "Universal";
      console.log(`🚗 Vehicle type identified: ${vehicleType}`);

      // Step 1: Find lanes that match the exact vehicle type first
      console.log(
        `🔍 Step 1: Looking for lanes with exact vehicle type: ${vehicleType}`
      );
      let availableLanes = await this.getAvailableLanesByType(vehicleType);

      // Step 2: If no exact match, try Universal lanes as they can handle any type
      if (availableLanes.length === 0 && vehicleType !== "Universal") {
        console.log(
          `🔍 Step 2: No exact match found, trying Universal lanes...`
        );
        availableLanes = await this.getAvailableLanesByType("Universal");
      }

      // Step 3: If still no lanes, try compatible lane types as fallback
      if (availableLanes.length === 0) {
        console.log(
          `🔍 Step 3: No Universal lanes, checking compatible lane types...`
        );
        const fallbackTypes =
          vehicleType === "Heavy"
            ? ["Light"]
            : vehicleType === "Light"
            ? ["Heavy"]
            : ["Heavy", "Light"];

        for (const fallbackType of fallbackTypes) {
          console.log(`🔍 Trying fallback type: ${fallbackType}`);
          availableLanes = await this.getAvailableLanesByType(fallbackType);
          if (availableLanes.length > 0) {
            console.log(
              `✅ Found ${availableLanes.length} available lanes of type: ${fallbackType}`
            );
            break;
          }
        }
      }

      if (availableLanes.length === 0) {
        throw new Error(
          `No available lanes found for vehicle type: ${vehicleType}. Please check lane configuration or capacity.`
        );
      }

      console.log(
        `✅ Found ${availableLanes.length} available lanes for assignment`
      );

      // Find best time slot and lane combination
      const assignment = await this.findOptimalAssignment(
        registration,
        availableLanes
      );

      if (!assignment) {
        throw new Error("No available time slots found");
      }

      // Create the assignment
      const assignmentData = {
        registrationId: registration.id,
        vehicleId: registration.id, // Using registration ID as vehicle ID for now
        laneId: assignment.laneId,
        timeSlot: assignment.timeSlot,
        assignedDate: assignment.assignedDate,
        queuePosition: assignment.queuePosition,
        estimatedStartTime: assignment.estimatedStartTime,
        estimatedEndTime: assignment.estimatedEndTime,
        status: "assigned",
        assignedBy: "system",
        assignedAt: new Date().toISOString(),
      };

      // Update registration with assignment details
      await apiService.put(`/registrations/${registration.id}`, {
        status: "assigned",
        assignedLane: assignment.laneId,
        assignedTimeSlot: assignment.timeSlot,
        assignedDate: assignment.assignedDate,
        queuePosition: assignment.queuePosition,
      });

      // Add vehicle to lane queue
      const vehicleData = {
        id: registration.id,
        vehicleRegistration: registration.vehicleRegistration,
        customerName: registration.customerName,
        vehicleType: registration.vehicleType,
        inspectionTypes: registration.inspectionTypes,
        timeSlot: assignment.timeSlot,
        queuePosition: assignment.queuePosition,
        status: "waiting",
      };

      console.log("🚛 Adding vehicle to lane queue:", {
        laneId: assignment.laneId,
        vehicleData: vehicleData,
      });

      const laneAssignmentResult = await laneService.assignVehicle(
        assignment.laneId,
        { vehicleData }
      );
      console.log("🚛 Lane assignment result:", laneAssignmentResult);

      console.log("🎯 Auto-assignment completed:", assignmentData);
      return { success: true, data: assignmentData };
    } catch (error) {
      console.error("💥 Error in auto-assignment:", error);
      throw error;
    }
  }

  // Get available lanes by vehicle type following 3/2/2 formation
  async getAvailableLanesByType(vehicleType) {
    try {
      console.log(`🔍 Getting available lanes for type: ${vehicleType}`);

      // Get all lanes
      const lanesResponse = await laneService.getLanes();
      const allLanes =
        lanesResponse.lanes || lanesResponse.data || lanesResponse;
      console.log(`🔍 Raw lanes response:`, lanesResponse);
      console.log(`🔍 Extracted lanes:`, allLanes);

      // Filter lanes by type and status
      const compatibleLanes = allLanes.filter((lane) => {
        const isActive = lane.status && lane.status.toLowerCase() === "active";
        // Use testType directly from server (no fallback)
        const laneTestType = lane.testType;
        const isCompatible =
          laneTestType === vehicleType || laneTestType === "Universal";
        const hasCapacity =
          (lane.assignedVehicles?.length || 0) < (lane.maxQueueSize || 10);

        console.log(`🔍 Lane ${lane.laneName || lane.name}:`, {
          status: lane.status,
          isActive,
          testType: lane.testType,
          laneTestType,
          vehicleType,
          isCompatible,
          assignedVehicles: lane.assignedVehicles?.length || 0,
          maxQueueSize: lane.maxQueueSize || 10,
          hasCapacity,
          passes: isActive && isCompatible && hasCapacity,
        });

        return isActive && isCompatible && hasCapacity;
      });

      // Apply 3/2/2 formation limits
      const maxLanesForType = this.laneFormation[vehicleType] || 2;
      const availableLanes = compatibleLanes.slice(0, maxLanesForType);

      console.log(
        `🔍 Found ${availableLanes.length} available lanes for ${vehicleType} (max: ${maxLanesForType})`
      );
      return availableLanes;
    } catch (error) {
      console.error("💥 Error getting available lanes:", error);
      return [];
    }
  }

  // Find optimal assignment considering time slots and queue capacity
  async findOptimalAssignment(registration, availableLanes) {
    try {
      console.log(
        `⏰ Finding optimal assignment for registration ${registration.id}...`
      );

      const preferredDate =
        registration.preferredDate || new Date().toISOString().split("T")[0];
      const today = new Date().toISOString().split("T")[0];

      // Start from preferred date or today, whichever is later
      let targetDate = preferredDate >= today ? preferredDate : today;

      // Try up to 7 days to find an available slot
      for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
        const checkDate = new Date(targetDate);
        checkDate.setDate(checkDate.getDate() + dayOffset);
        const dateStr = checkDate.toISOString().split("T")[0];

        console.log(`📅 Checking availability for date: ${dateStr}`);

        // Check each time slot for this date
        for (const slot of this.timeSlots) {
          // Check each available lane
          for (const lane of availableLanes) {
            const assignment = await this.checkSlotAvailability(
              lane,
              slot,
              dateStr
            );
            if (assignment) {
              console.log(
                `✅ Found available slot: ${dateStr} ${slot.startTime} in lane ${lane.laneName}`
              );
              return {
                laneId: lane.id,
                timeSlot: slot,
                assignedDate: dateStr,
                queuePosition: assignment.queuePosition,
                estimatedStartTime: assignment.estimatedStartTime,
                estimatedEndTime: assignment.estimatedEndTime,
              };
            }
          }
        }
      }

      console.log("❌ No available slots found within 7 days");
      return null;
    } catch (error) {
      console.error("💥 Error finding optimal assignment:", error);
      return null;
    }
  }

  // Check if a specific time slot in a lane is available
  async checkSlotAvailability(lane, timeSlot, date) {
    try {
      // Get current assignments for this lane on this date and time slot
      const assignments = await apiService.get(
        `/assignments?laneId=${lane.id}&date=${date}&timeSlot=${timeSlot.id}`
      );
      const currentAssignments = assignments.data || assignments || [];

      if (currentAssignments.length < timeSlot.capacity) {
        const queuePosition = currentAssignments.length + 1;
        const startTime = new Date(`${date}T${timeSlot.startTime}:00`);

        // Calculate estimated start time based on queue position
        const minutesDelay = (queuePosition - 1) * 10; // 10 minutes per car
        const estimatedStartTime = new Date(
          startTime.getTime() + minutesDelay * 60000
        );
        const estimatedEndTime = new Date(
          estimatedStartTime.getTime() + 10 * 60000
        ); // 10 minutes per inspection

        return {
          queuePosition,
          estimatedStartTime: estimatedStartTime.toISOString(),
          estimatedEndTime: estimatedEndTime.toISOString(),
        };
      }

      return null; // Slot is full
    } catch (error) {
      console.error("💥 Error checking slot availability:", error);
      return null;
    }
  }

  // Get all pending registrations (for approval UI)
  async getPendingRegistrations() {
    try {
      const response = await apiService.get(
        "/registrations?status=pending_approval"
      );

      console.log("🔍 Pending registrations response:", response);

      // Handle different response formats from the API
      let registrations = [];
      if (response && Array.isArray(response)) {
        registrations = response;
      } else if (response && response.data && Array.isArray(response.data)) {
        registrations = response.data;
      } else if (
        response &&
        response.registrations &&
        Array.isArray(response.registrations)
      ) {
        registrations = response.registrations;
      } else if (response && typeof response === "object") {
        // If response is an object, check if it has registration properties
        console.log(
          "⚠️ Response is an object, not an array. Keys:",
          Object.keys(response)
        );
        registrations = [];
      } else {
        console.warn(
          "⚠️ Unexpected response format for pending registrations:",
          response
        );
        registrations = [];
      }

      console.log(`✅ Processed ${registrations.length} pending registrations`);
      return registrations;
    } catch (error) {
      console.error("💥 Error getting pending registrations:", error);
      return [];
    }
  }

  // Get registration statistics
  async getRegistrationStats() {
    try {
      const [pending, approved, rejected, assigned] = await Promise.all([
        apiService.get("/registrations?status=pending_approval"),
        apiService.get("/registrations?status=approved"),
        apiService.get("/registrations?status=rejected"),
        apiService.get("/registrations?status=assigned"),
      ]);

      // Helper function to extract array from response
      const extractArray = (response) => {
        if (Array.isArray(response)) return response;
        if (response && Array.isArray(response.data)) return response.data;
        if (response && Array.isArray(response.registrations))
          return response.registrations;
        return [];
      };

      const pendingCount = extractArray(pending).length;
      const approvedCount = extractArray(approved).length;
      const rejectedCount = extractArray(rejected).length;
      const assignedCount = extractArray(assigned).length;

      return {
        pending: pendingCount,
        approved: approvedCount,
        rejected: rejectedCount,
        assigned: assignedCount,
        total: pendingCount + approvedCount + rejectedCount + assignedCount,
      };
    } catch (error) {
      console.error("💥 Error getting registration stats:", error);
      return { pending: 0, approved: 0, rejected: 0, assigned: 0, total: 0 };
    }
  }
}

export default new BookingRegistrationService();
