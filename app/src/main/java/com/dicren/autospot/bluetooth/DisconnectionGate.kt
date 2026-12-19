package com.dicren.autospot.bluetooth

/**
 * Ensures one disconnection is handled per connection session.
 *
 * Car head units usually emit several disconnect broadcasts (ACL, A2DP, headset, adapter) as
 * they power off. [DisconnectionDebouncer] only covers a 10-second burst; a later broadcast used
 * to start a second save at the same spot. This gate stays disarmed after the first handled
 * disconnection until the device connects again.
 *
 * A new gate starts armed so a monitor started while the car is already connected still saves on
 * its first disconnection.
 */
class DisconnectionGate {
    private val disarmedAddresses = mutableSetOf<String>()

    @Synchronized
    fun onConnected(deviceAddress: String?) {
        if (deviceAddress != null) disarmedAddresses.remove(deviceAddress)
    }

    /** Returns true when this disconnection should be handled, and disarms the device. */
    @Synchronized
    fun tryHandleDisconnection(deviceAddress: String): Boolean = disarmedAddresses.add(deviceAddress)
}
