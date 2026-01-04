/**
 * Utility functions for calculating order ETA (Estimated Time of Arrival)
 */

type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'ready' | 'completed' | 'cancelled';

interface OrderForETA {
  status: OrderStatus;
  created_at: string;
  pickup_time?: string | null;
  items?: any[];
}

/**
 * Calculate estimated prep time in minutes based on order complexity
 */
function calculatePrepTime(order: OrderForETA): number {
  const items = Array.isArray(order.items) ? order.items : [];
  const itemCount = items.reduce((sum, item) => sum + (item.quantity || 1), 0);
  
  // Base time: 5 minutes
  let baseTime = 5;
  
  // Add time based on number of items
  // First 3 items: 5 min each
  // 4-6 items: 3 min each additional
  // 7+ items: 2 min each additional
  if (itemCount <= 3) {
    baseTime = itemCount * 5;
  } else if (itemCount <= 6) {
    baseTime = 15 + (itemCount - 3) * 3;
  } else {
    baseTime = 24 + (itemCount - 6) * 2;
  }
  
  // Check for complexity modifiers
  let hasComplexModifiers = false;
  for (const item of items) {
    if (item.modifiers && Array.isArray(item.modifiers) && item.modifiers.length > 2) {
      hasComplexModifiers = true;
      break;
    }
  }
  
  // Add extra time for complex orders
  if (hasComplexModifiers) {
    baseTime += 3;
  }
  
  // Cap at reasonable maximums
  return Math.min(baseTime, 45);
}

/**
 * Calculate ETA based on order status and time
 */
export function calculateOrderETA(order: OrderForETA): {
  eta: Date | null;
  etaMinutes: number | null;
  message: string;
  status: 'ready' | 'preparing' | 'waiting' | 'completed' | 'cancelled';
} {
  const now = new Date();
  const createdAt = new Date(order.created_at);
  
  // Handle completed and cancelled orders
  if (order.status === 'completed') {
    return {
      eta: null,
      etaMinutes: null,
      message: 'Order completed',
      status: 'completed'
    };
  }
  
  if (order.status === 'cancelled') {
    return {
      eta: null,
      etaMinutes: null,
      message: 'Order cancelled',
      status: 'cancelled'
    };
  }
  
  // If order is ready
  if (order.status === 'ready') {
    return {
      eta: now,
      etaMinutes: 0,
      message: 'Your order is ready for pickup!',
      status: 'ready'
    };
  }
  
  // Calculate base prep time
  const prepTimeMinutes = calculatePrepTime(order);
  
  // Check if there's a scheduled pickup time
  if (order.pickup_time) {
    const pickupTime = new Date(order.pickup_time);
    const minutesUntilPickup = Math.round((pickupTime.getTime() - now.getTime()) / 1000 / 60);
    
    // If pickup time is in the future, use that as ETA
    if (minutesUntilPickup > 0) {
      return {
        eta: pickupTime,
        etaMinutes: minutesUntilPickup,
        message: `Scheduled for pickup in ${minutesUntilPickup} minute${minutesUntilPickup !== 1 ? 's' : ''}`,
        status: order.status === 'preparing' ? 'preparing' : 'waiting'
      };
    }
  }
  
  // Calculate estimated completion time from creation
  const estimatedCompletion = new Date(createdAt.getTime() + prepTimeMinutes * 60 * 1000);
  const minutesRemaining = Math.round((estimatedCompletion.getTime() - now.getTime()) / 1000 / 60);
  
  // If we're past the estimated time, order should be ready soon
  if (minutesRemaining <= 0) {
    if (order.status === 'preparing') {
      return {
        eta: new Date(now.getTime() + 2 * 60 * 1000), // 2 minutes
        etaMinutes: 2,
        message: 'Almost ready! Should be ready in ~2 minutes',
        status: 'preparing'
      };
    } else {
      return {
        eta: new Date(now.getTime() + 5 * 60 * 1000), // 5 minutes
        etaMinutes: 5,
        message: 'Preparing your order... Ready in ~5 minutes',
        status: 'waiting'
      };
    }
  }
  
  // Normal case: show remaining time
  const statusMessage = order.status === 'preparing' 
    ? `Being prepared now • Ready in ~${minutesRemaining} minute${minutesRemaining !== 1 ? 's' : ''}`
    : `In queue • Ready in ~${minutesRemaining} minute${minutesRemaining !== 1 ? 's' : ''}`;
  
  return {
    eta: estimatedCompletion,
    etaMinutes: minutesRemaining,
    message: statusMessage,
    status: order.status === 'preparing' ? 'preparing' : 'waiting'
  };
}

/**
 * Get a human-readable ETA message
 */
export function getETAMessage(order: OrderForETA): string {
  return calculateOrderETA(order).message;
}

/**
 * Get remaining minutes until order is ready
 */
export function getETAMinutes(order: OrderForETA): number | null {
  return calculateOrderETA(order).etaMinutes;
}

/**
 * Format ETA as a time string
 */
export function formatETA(eta: Date | null): string {
  if (!eta) return '';
  
  const hours = eta.getHours();
  const minutes = eta.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 || 12;
  const displayMinutes = minutes.toString().padStart(2, '0');
  
  return `${displayHours}:${displayMinutes} ${ampm}`;
}

