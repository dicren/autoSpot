package com.dicren.autospot.ui.parking.components

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ViewList
import androidx.compose.material.icons.filled.BarChart
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.DeleteSweep
import androidx.compose.material.icons.filled.Map
import androidx.compose.material.icons.filled.Public
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.dicren.autospot.R
import com.dicren.autospot.data.ParkingLocationEntity
import com.dicren.autospot.ui.components.TooltippedIconButton
import com.dicren.autospot.ui.format.ParkingCalendar
import com.dicren.autospot.ui.format.ParkingTimeFormatter
import com.dicren.autospot.ui.format.formatAddress
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.util.Locale

/**
 * The parking history, either the whole of a scope or only the group of spots the map is showing.
 *
 * It has two faces, switched from the header: the list, newest first, and a calendar of the days
 * that hold spots. The list is the one that opens, because "where did I park today" is the common
 * question and the newest spot is always on top of it.
 *
 * The header carries the way out to the map: one vehicle at a time, and — only when there is more
 * than one — every vehicle at once. Both need at least one spot, because there would be nothing
 * to draw.
 */
@Composable
fun HistorySheet(
    locations: List<ParkingLocationEntity>,
    timeFormatter: ParkingTimeFormatter,
    nowMillis: Long,
    onLocationSelected: (ParkingLocationEntity) -> Unit,
    onDeleteLocation: (ParkingLocationEntity) -> Unit,
    onRequestClearAll: () -> Unit,
    modifier: Modifier = Modifier,
    /** Vehicle names by id; only read when [showVehicleNames] is true. */
    vehicleNames: Map<Long, String> = emptyMap(),
    /** True while the list mixes vehicles, so each row says which one its spot belongs to. */
    showVehicleNames: Boolean = false,
    /** True when the list holds a map cluster instead of a vehicle's history. */
    isClusterScoped: Boolean = false,
    /** Null hides the button (nothing to show, or the screen has no map). */
    onShowOnMap: (() -> Unit)? = null,
    /** Non-null only when there is more than one vehicle to show. */
    onShowAllVehiclesOnMap: (() -> Unit)? = null,
    /** Opens the statistics page. Null while the list is a single group of spots. */
    onShowStats: (() -> Unit)? = null,
    /**
     * Asks the host to grow the sheet. The calendar calls it when a day is picked, because that
     * day's spots sit under the grid and a half-expanded sheet would hide them.
     */
    onRevealEntries: () -> Unit = {},
) {
    var isCalendar by rememberSaveable { mutableStateOf(false) }

    Column(
        modifier =
            modifier
                .fillMaxWidth()
                .padding(16.dp),
    ) {
        HistoryHeader(
            hasLocations = locations.isNotEmpty(),
            isCalendar = isCalendar,
            clearLabel =
                stringResource(
                    if (isClusterScoped) R.string.clear_group else R.string.clear_all,
                ),
            onToggleView = { isCalendar = !isCalendar },
            onRequestClearAll = onRequestClearAll,
            onShowOnMap = onShowOnMap,
            onShowAllVehiclesOnMap = onShowAllVehiclesOnMap,
            onShowStats = onShowStats,
        )

        Spacer(modifier = Modifier.height(16.dp))

        when {
            locations.isEmpty() -> {
                EmptyHistory()
            }

            isCalendar -> {
                // Grouping a long history by day takes long enough to drop frames, so it happens
                // off the main thread and the face shows a spinner until it is ready.
                val calendar by
                    produceState<ParkingCalendar?>(initialValue = null, locations) {
                        value = withContext(Dispatchers.Default) { ParkingCalendar(locations) }
                    }
                val ready = calendar
                if (ready == null) {
                    CalendarLoading()
                } else {
                    HistoryCalendar(
                        calendar = ready,
                        timeFormatter = timeFormatter,
                        nowMillis = nowMillis,
                        onLocationSelected = onLocationSelected,
                        onDeleteLocation = onDeleteLocation,
                        vehicleNames = vehicleNames,
                        showVehicleNames = showVehicleNames,
                        onRevealEntries = onRevealEntries,
                    )
                }
            }

            else -> {
                LazyColumn {
                    items(locations, key = { it.id }) { location ->
                        HistoryRow(
                            location = location,
                            timeFormatter = timeFormatter,
                            nowMillis = nowMillis,
                            vehicleNames = vehicleNames,
                            showVehicleName = showVehicleNames,
                            onLocationSelected = onLocationSelected,
                            onDeleteLocation = onDeleteLocation,
                        )
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(32.dp))
    }
}

/** Shown while the calendar groups a long history by day, off the main thread. */
@Composable
private fun CalendarLoading() {
    Box(
        modifier = Modifier.fillMaxWidth().height(220.dp),
        contentAlignment = Alignment.Center,
    ) {
        CircularProgressIndicator()
    }
}

/**
 * The title and every action of the sheet. The actions are icons with tooltips: three of them
 * (map, list/calendar, clear) are only glyphs, and an unlabelled icon is a guess.
 */
@Composable
private fun HistoryHeader(
    hasLocations: Boolean,
    isCalendar: Boolean,
    clearLabel: String,
    onToggleView: () -> Unit,
    onRequestClearAll: () -> Unit,
    onShowOnMap: (() -> Unit)?,
    onShowAllVehiclesOnMap: (() -> Unit)?,
    onShowStats: (() -> Unit)?,
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            text = stringResource(R.string.history_title),
            style = MaterialTheme.typography.titleLarge,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.weight(1f),
        )
        // The statistics stay reachable with an empty history: the all-time counters still have
        // something to say after "clear all".
        onShowStats?.let {
            TooltippedIconButton(
                imageVector = Icons.Default.BarChart,
                label = stringResource(R.string.stats_title),
                onClick = it,
            )
        }
        if (hasLocations) {
            // One icon per scope: the map glyph means "this vehicle", the globe "all of them".
            onShowOnMap?.let {
                TooltippedIconButton(
                    imageVector = Icons.Default.Map,
                    label = stringResource(R.string.view_vehicle_on_map),
                    onClick = it,
                )
            }
            onShowAllVehiclesOnMap?.let {
                TooltippedIconButton(
                    imageVector = Icons.Default.Public,
                    label = stringResource(R.string.view_all_on_map),
                    onClick = it,
                )
            }
            TooltippedIconButton(
                // The icon shows where the tap takes you, not where you are.
                imageVector =
                    if (isCalendar) {
                        Icons.AutoMirrored.Filled.ViewList
                    } else {
                        Icons.Default.CalendarMonth
                    },
                label =
                    stringResource(
                        if (isCalendar) R.string.history_list_view else R.string.history_calendar_view,
                    ),
                onClick = onToggleView,
            )
            TooltippedIconButton(
                imageVector = Icons.Default.DeleteSweep,
                label = clearLabel,
                onClick = onRequestClearAll,
                tint = MaterialTheme.colorScheme.error,
            )
        }
    }
}

/** One spot in either face of the sheet: its time, where it was, and its own delete button. */
@Composable
internal fun HistoryRow(
    location: ParkingLocationEntity,
    timeFormatter: ParkingTimeFormatter,
    nowMillis: Long,
    vehicleNames: Map<Long, String>,
    showVehicleName: Boolean,
    onLocationSelected: (ParkingLocationEntity) -> Unit,
    onDeleteLocation: (ParkingLocationEntity) -> Unit,
) {
    Row(
        modifier =
            Modifier
                .fillMaxWidth()
                .clickable { onLocationSelected(location) }
                .padding(vertical = 12.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = timeFormatter.format(location.timestamp, nowMillis),
                style = MaterialTheme.typography.bodyLarge,
            )
            Text(
                text =
                    detailLine(
                        location = location,
                        vehicleNames = vehicleNames,
                        showVehicleName = showVehicleName,
                    ),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        TooltippedIconButton(
            imageVector = Icons.Default.Delete,
            label = stringResource(R.string.delete),
            onClick = { onDeleteLocation(location) },
            tint = MaterialTheme.colorScheme.error,
        )
    }
    HorizontalDivider()
}

@Composable
private fun EmptyHistory() {
    Text(
        text = stringResource(R.string.no_history),
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        modifier =
            Modifier
                .fillMaxWidth()
                .padding(vertical = 32.dp),
        textAlign = TextAlign.Center,
    )
}

/**
 * The second line of a row: the address when it is known, the coordinates otherwise, and the
 * vehicle in front of it while the list mixes vehicles.
 */
private fun detailLine(
    location: ParkingLocationEntity,
    vehicleNames: Map<Long, String>,
    showVehicleName: Boolean,
): String {
    val where =
        formatAddress(location.street, location.locality)
            ?: formatCoordinates(location.latitude, location.longitude)
    return if (showVehicleName) {
        listOfNotNull(vehicleNames[location.vehicleId], where).joinToString(" · ")
    } else {
        where
    }
}

private fun formatCoordinates(
    lat: Double,
    lon: Double,
): String = String.format(Locale.US, "%.6f, %.6f", lat, lon)
