# 📋 Booking & Registration System Guide

## 🎯 Overview

The new Booking & Registration System implements a complete workflow from vehicle booking to lane assignment with the 3/2/2 formation rule.

## 🔄 Complete Workflow

### 1. **Booking Creation** (External/API)

```
Vehicle owner makes booking → API creates booking record
```

### 2. **Registration Process** (New System)

```
Booking exists → Registration created → Pending approval → Approved → Auto lane assignment
```

### 3. **Lane Assignment** (3/2/2 Formation)

```
Heavy: 3 lanes max    →  Auto-assigns to best Heavy/Universal lane
Universal: 2 lanes max  →  Auto-assigns to best Universal/any lane
Light: 2 lanes max    →  Auto-assigns to best Light/Universal lane
```

### 4. **Time Slot Management**

```
8 slots per day (9AM-5PM) → 6 cars per hour → 10 minutes per inspection
```

## 🚀 How to Use the System

### **Step 1: Access Registration Management**

1. Open the Electron app
2. Login with appropriate credentials (Admin/Manager/Quality Control)
3. Click the **"Registration Management"** tab

### **Step 2: Review Pending Registrations**

- View all registrations requiring approval
- Check vehicle details, customer info, preferred times
- See vehicle type (Heavy/Light/Universal)

### **Step 3: Approve or Reject**

- **✅ Approve**: Automatically assigns to optimal lane + time slot
- **❌ Reject**: Provide reason, customer gets notified

### **Step 4: Monitor Assignments**

- Switch to "All Registrations" tab
- View assigned lanes, time slots, queue positions
- Track registration status throughout the process

## 📊 Dashboard Features

### **Statistics Overview**

- **Pending Approval**: Count of registrations waiting
- **Approved**: Successfully approved registrations
- **Lane Assigned**: Vehicles assigned to lanes
- **Rejected**: Rejected registrations with reasons
- **Total**: Overall registration volume

### **Registration Details**

- Vehicle registration number
- Customer name and contact
- Vehicle type and inspection types
- Preferred date/time
- Current status and history
- Queue position and estimated times

## 🏗️ 3/2/2 Formation Logic

### **Lane Distribution**

```
Heavy Vehicles:     Max 3 lanes (overflow to Universal)
Universal Vehicles: Max 2 lanes (can use any type)
Light Vehicles:     Max 2 lanes (overflow to Universal)
```

### **Assignment Priority**

1. **Heavy Vehicle** → Heavy lanes first, Universal backup
2. **Light Vehicle** → Light lanes first, Universal backup
3. **Universal Vehicle** → Universal first, then any available

## ⏰ Time Slot System

### **Daily Schedule**

- **Working Hours**: 9:00 AM - 5:00 PM
- **Time Slots**: 8 slots (1 hour each)
- **Capacity**: 6 cars per slot
- **Duration**: 10 minutes per inspection

### **Overflow Handling**

1. Current slot full → Next available slot
2. All day slots full → Next day assignment
3. Searches up to 7 days for availability

## 🔧 System Features

### **Automatic Assignment**

- Validates booking exists before registration
- Enforces 3/2/2 formation compliance
- Finds optimal time slot automatically
- Calculates queue positions and estimated times

### **Manual Controls**

- Approve/reject with reasons
- View detailed registration information
- Track assignment history
- Monitor lane utilization

### **Error Handling**

- Graceful API response handling
- Fallback for missing data
- Clear error messages
- Robust validation

## 📱 User Interface

### **Registration Management Tab**

- **Dashboard**: Real-time statistics
- **Pending Table**: Vehicles awaiting approval
- **All Registrations**: Complete history
- **Action Buttons**: Quick approve/reject
- **Detail Views**: Comprehensive information

### **Status Indicators**

- 🟡 **Pending Approval**: Yellow warning badge
- 🟢 **Approved**: Green success badge
- 🔵 **Assigned**: Blue info badge
- 🔴 **Rejected**: Red error badge

## 🎉 Benefits

### **For Administrators**

- ✅ Streamlined approval process
- ✅ Automatic lane optimization
- ✅ Real-time monitoring dashboard
- ✅ Compliance with 3/2/2 formation

### **For Customers**

- ✅ Guaranteed booking validation
- ✅ Optimal time slot assignment
- ✅ Clear status updates
- ✅ Reduced waiting times

### **For Operations**

- ✅ Balanced lane utilization
- ✅ Efficient queue management
- ✅ Predictable scheduling
- ✅ Overflow protection

## 🚀 Next Steps

1. **Test the approval workflow** with pending registrations
2. **Monitor lane assignments** and formation compliance
3. **Review time slot utilization** throughout the day
4. **Customize approval criteria** as needed
5. **Integrate with notification systems** for customer updates

The system is now ready for production use! 🎯
