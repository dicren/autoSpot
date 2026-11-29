package com.dicren.autospot.diagnostics

/**
 * The events kept in memory to give a diagnostic report some context.
 *
 * A closed enum on purpose: a report is built from these labels only, so no location, vehicle
 * name, Bluetooth address or street name can leak into it by accident. Adding an event is cheap;
 * adding one that needs a parameter is not, and that is the point.
 */
enum class DiagnosticEvent(
    val label: String,
) {
    MONITOR_STARTED("monitor started"),
    MONITOR_STOPPED("monitor stopped"),
    MONITOR_PERMISSIONS_LOST("monitor stopped: permissions lost"),
    MONITOR_FOREGROUND_FAILED("monitor could not enter the foreground"),
    DISCONNECTION_DETECTED("car Bluetooth disconnected"),
    SAVE_STARTED("save started"),
    SAVE_SUCCEEDED("save succeeded"),
    SAVE_FAILED("save failed"),
    SAVE_NO_FIX("save skipped: no usable location fix"),
}
