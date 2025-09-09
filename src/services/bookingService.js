import config from "../utils/config";

class BookingService {
  constructor() {
    this.baseUrl = "https://532a0ecb4367.ngrok-free.app/api/bookings";
  }

  async getAllBookings() {
    try {
      console.log("🔄 Fetching all bookings from:", this.baseUrl);

      const response = await fetch(this.baseUrl, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          // Add auth token if available
          ...(localStorage.getItem("auth_token") && {
            Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
          }),
        },
      });

      console.log("📡 Bookings API Response Status:", response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("❌ Bookings API Error:", response.status, errorText);
        throw new Error(
          `HTTP error! status: ${response.status} - ${errorText}`
        );
      }

      const data = await response.json();
      console.log("✅ Bookings API Response Data:", data);

      // Handle different response formats
      if (data.bookings && Array.isArray(data.bookings)) {
        return { success: true, data: data.bookings };
      } else if (Array.isArray(data)) {
        return { success: true, data: data };
      } else if (data.data && Array.isArray(data.data)) {
        return { success: true, data: data.data };
      } else {
        console.warn("⚠️ Unexpected bookings response format:", data);
        return { success: true, data: [] };
      }
    } catch (error) {
      console.error("💥 Error fetching bookings:", error);
      throw error;
    }
  }

  async getBookingById(id) {
    try {
      console.log(`🔄 Fetching booking ${id} from:`, `${this.baseUrl}/${id}`);

      const response = await fetch(`${this.baseUrl}/${id}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          ...(localStorage.getItem("auth_token") && {
            Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
          }),
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return { success: true, data: data };
    } catch (error) {
      console.error(`💥 Error fetching booking ${id}:`, error);
      throw error;
    }
  }

  async createBooking(bookingData) {
    try {
      console.log("🔄 Creating booking:", bookingData);

      const response = await fetch(this.baseUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          ...(localStorage.getItem("auth_token") && {
            Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
          }),
        },
        body: JSON.stringify(bookingData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `HTTP error! status: ${response.status} - ${errorText}`
        );
      }

      const data = await response.json();
      console.log("✅ Booking created:", data);
      return { success: true, data: data };
    } catch (error) {
      console.error("💥 Error creating booking:", error);
      throw error;
    }
  }

  async updateBooking(id, bookingData) {
    try {
      console.log(`🔄 Updating booking ${id}:`, bookingData);

      const response = await fetch(`${this.baseUrl}/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          ...(localStorage.getItem("auth_token") && {
            Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
          }),
        },
        body: JSON.stringify(bookingData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `HTTP error! status: ${response.status} - ${errorText}`
        );
      }

      const data = await response.json();
      console.log("✅ Booking updated:", data);
      return { success: true, data: data };
    } catch (error) {
      console.error(`💥 Error updating booking ${id}:`, error);
      throw error;
    }
  }

  async deleteBooking(id) {
    try {
      console.log(`🔄 Deleting booking ${id}`);

      const response = await fetch(`${this.baseUrl}/${id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          ...(localStorage.getItem("auth_token") && {
            Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
          }),
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `HTTP error! status: ${response.status} - ${errorText}`
        );
      }

      const data = await response.json();
      console.log("✅ Booking deleted:", data);
      return { success: true, data: data };
    } catch (error) {
      console.error(`💥 Error deleting booking ${id}:`, error);
      throw error;
    }
  }

  // Helper method to assign booking to lane
  async assignBookingToLane(bookingId, laneId) {
    try {
      console.log(`🔄 Assigning booking ${bookingId} to lane ${laneId}`);

      // First, get the booking details
      const bookingResponse = await this.getBookingById(bookingId);
      if (!bookingResponse.success) {
        throw new Error("Failed to get booking details");
      }

      const booking = bookingResponse.data;

      // Update booking status
      const updateData = {
        status: "assigned",
        assignedLane: laneId,
        assignedTime: new Date().toISOString(),
      };

      const result = await this.updateBooking(bookingId, updateData);

      // Also need to update the lane with the vehicle assignment
      // This will be handled by the LaneAssignment component using laneApiService

      return result;
    } catch (error) {
      console.error(`💥 Error assigning booking to lane:`, error);
      throw error;
    }
  }
}

const bookingService = new BookingService();
export default bookingService;
