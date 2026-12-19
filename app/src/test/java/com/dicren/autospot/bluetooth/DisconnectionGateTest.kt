package com.dicren.autospot.bluetooth

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class DisconnectionGateTest {
    private val gate = DisconnectionGate()

    @Test
    fun `a fresh gate handles the first disconnection`() {
        assertTrue(gate.tryHandleDisconnection("AA:BB:CC:DD:EE:01"))
    }

    @Test
    fun `repeated disconnections are ignored until the device connects again`() {
        assertTrue(gate.tryHandleDisconnection("AA:BB:CC:DD:EE:01"))
        assertFalse(gate.tryHandleDisconnection("AA:BB:CC:DD:EE:01"))
        assertFalse(gate.tryHandleDisconnection("AA:BB:CC:DD:EE:01"))

        gate.onConnected("AA:BB:CC:DD:EE:01")

        assertTrue(gate.tryHandleDisconnection("AA:BB:CC:DD:EE:01"))
    }

    @Test
    fun `devices are gated independently`() {
        assertTrue(gate.tryHandleDisconnection("AA:BB:CC:DD:EE:01"))
        assertTrue(gate.tryHandleDisconnection("AA:BB:CC:DD:EE:02"))
        assertFalse(gate.tryHandleDisconnection("AA:BB:CC:DD:EE:01"))
    }

    @Test
    fun `a null connection address does not rearm anything`() {
        assertTrue(gate.tryHandleDisconnection("AA:BB:CC:DD:EE:01"))

        gate.onConnected(null)

        assertFalse(gate.tryHandleDisconnection("AA:BB:CC:DD:EE:01"))
    }
}
