package com.dicren.autospot.ui.stats

import androidx.annotation.StringRes
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.Card
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.dicren.autospot.R
import com.dicren.autospot.ui.components.TooltippedIconButton
import com.dicren.autospot.ui.format.firstDayOfWeek
import com.dicren.autospot.ui.format.formatAddress
import com.dicren.autospot.ui.format.weekdayLabels
import com.dicren.autospot.ui.parking.ParkingUiState
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.text.NumberFormat
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.time.format.TextStyle
import java.util.Locale

// Widest the statistics column grows; a phone never reaches it.
private val StatsMaxWidth = 720.dp

/**
 * The statistics page: what the saved spots add up to, in four layers.
 *
 * The summary, the trend and the time-of-day charts read the all-time counters, so they keep
 * counting after the history cap drops old spots. Places need coordinates and addresses, which only
 * the retained history has, and the card says so instead of pretending the numbers cover the whole
 * life of the app.
 *
 * The scope switch mirrors the history sheet: one vehicle by default, every vehicle when the sheet
 * was opened from the overview of all of them.
 */
@Composable
fun StatsScreen(
    state: ParkingUiState,
    onClose: () -> Unit,
    modifier: Modifier = Modifier,
    now: LocalDate = LocalDate.now(),
) {
    // `LocalConfiguration` is the configuration-aware read: the locale has to follow a language
    // change without the screen being recreated.
    val locale = LocalConfiguration.current.locales[0]
    val countFormat = remember(locale) { NumberFormat.getIntegerInstance(locale) }
    val decimalFormat =
        remember(locale) {
            NumberFormat.getNumberInstance(locale).apply { maximumFractionDigits = 1 }
        }
    val percentFormat = remember(locale) { NumberFormat.getPercentInstance(locale) }
    val dateFormat =
        remember(locale) {
            DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM).withLocale(locale)
        }

    val canSwitchScope = state.vehicles.size > 1 && state.activeVehicle != null
    // Without an active vehicle there is no "this vehicle" to show, so the page opens on all of them.
    var allVehicles by rememberSaveable {
        mutableStateOf(state.isShowingAllVehicles || state.activeVehicle == null)
    }

    val scopeIds =
        if (allVehicles) {
            state.vehicles.mapTo(mutableSetOf()) {
                it.id
            }
        } else {
            setOfNotNull(state.activeVehicle?.id)
        }
    val scopedLocations = if (allVehicles) state.allLocations else state.locations
    val dayCounts = remember(state.dayCounts, scopeIds) { state.dayCounts.filter { it.vehicleId in scopeIds } }
    val slotCounts = remember(state.slotCounts, scopeIds) { state.slotCounts.filter { it.vehicleId in scopeIds } }
    // Long histories make the calculation heavy enough to be visible: it runs off the main thread
    // and the page shows its loading state until the result is ready. The value is cleared on every
    // input change so the previous scope's numbers are never shown under the new one.
    var computedStats by remember { mutableStateOf<ParkingStats?>(null) }
    LaunchedEffect(scopedLocations, dayCounts, slotCounts, now) {
        computedStats = null
        computedStats = withContext(Dispatchers.Default) { ParkingStats(scopedLocations, dayCounts, slotCounts, now) }
    }

    val firstDay = firstDayOfWeek(locale)
    val weekdayNames = remember(locale, firstDay) { weekdayLabels(firstDay, locale) }
    // The charts store weekdays in ISO order; the bars have to follow the locale's week instead.
    val weekdayOrder = remember(firstDay) { (0..6).map { (firstDay.value - 1 + it) % 7 } }

    Surface(modifier = modifier.fillMaxSize()) {
        // A tablet would otherwise stretch every card across 1 200 dp. The page keeps a
        // readable column and centres it; on a phone this is the full width.
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
            Column(
                modifier =
                    Modifier
                        .fillMaxHeight()
                        .widthIn(max = StatsMaxWidth)
                        .windowInsetsPadding(WindowInsets.safeDrawing),
            ) {
                StatsHeader(onClose = onClose)

                if (canSwitchScope) {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        FilterChip(
                            selected = !allVehicles,
                            onClick = { allVehicles = false },
                            label = { Text(stringResource(R.string.stats_scope_vehicle)) },
                        )
                        FilterChip(
                            selected = allVehicles,
                            onClick = { allVehicles = true },
                            label = { Text(stringResource(R.string.stats_scope_all)) },
                        )
                    }
                }

                val stats = computedStats
                if (stats == null) {
                    LoadingStats()
                    return@Column
                }

                if (stats.isEmpty) {
                    EmptyStats()
                    return@Column
                }

                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    item {
                        SectionCard(titleRes = null) {
                            Text(
                                text = countFormat.format(stats.totalSaved),
                                style = MaterialTheme.typography.displaySmall,
                            )
                            Text(
                                text = stringResource(R.string.stats_total_saved),
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                            stats.firstDay?.let { first ->
                                Text(
                                    text = stringResource(R.string.stats_since, dateFormat.format(first)),
                                    style = MaterialTheme.typography.labelMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                            HorizontalDivider()
                            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                StatCell(
                                    value = countFormat.format(stats.savedThisMonth),
                                    label = stringResource(R.string.stats_this_month),
                                    modifier = Modifier.weight(1f),
                                )
                                StatCell(
                                    value = countFormat.format(stats.savedLastSevenDays),
                                    label = stringResource(R.string.stats_last_7_days),
                                    modifier = Modifier.weight(1f),
                                )
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                StatCell(
                                    value = decimalFormat.format(stats.savedPerWeek),
                                    label = stringResource(R.string.stats_per_week),
                                    modifier = Modifier.weight(1f),
                                )
                                StatCell(
                                    value = countFormat.format(stats.longestStreakDays),
                                    label = stringResource(R.string.stats_streak),
                                    modifier = Modifier.weight(1f),
                                )
                            }
                            StatCell(
                                value = countFormat.format(stats.activeDays),
                                label = stringResource(R.string.stats_active_days),
                                modifier = Modifier.fillMaxWidth(),
                            )
                            Text(
                                text = stringResource(R.string.stats_all_time_note),
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }

                    item {
                        SectionCard(titleRes = R.string.stats_by_hour) {
                            BarChart(
                                bars =
                                    stats.hours.mapIndexed { hour, count ->
                                        ChartBar(
                                            value = count,
                                            // Every bar labelled would not fit; the quarter hours are
                                            // enough to read the shape.
                                            label = if (hour % 6 == 0 || hour == 23) hour.toString() else null,
                                        )
                                    },
                            )
                        }
                    }

                    item {
                        SectionCard(titleRes = R.string.stats_by_weekday) {
                            BarChart(
                                bars =
                                    weekdayOrder.mapIndexed { index, isoIndex ->
                                        ChartBar(
                                            value = stats.weekdays[isoIndex],
                                            label = weekdayNames[index],
                                        )
                                    },
                            )
                        }
                    }

                    item {
                        SectionCard(titleRes = R.string.stats_heatmap) {
                            WeekdayHourHeatmap(
                                values = stats.heatmap,
                                firstDayOfWeek = firstDay,
                                labels = weekdayNames,
                            )
                        }
                    }

                    item {
                        SectionCard(titleRes = R.string.stats_by_month) {
                            BarChart(
                                bars =
                                    stats.months.mapIndexed { index, month ->
                                        ChartBar(
                                            value = month.count,
                                            // Only every other month is labelled: twelve abbreviations
                                            // at this width would collide.
                                            label =
                                                if (index % 2 == 0) {
                                                    month.month.month.getDisplayName(TextStyle.SHORT, locale)
                                                } else {
                                                    null
                                                },
                                        )
                                    },
                            )
                        }
                    }

                    item {
                        SectionCard(titleRes = R.string.stats_day_parts) {
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                StatCell(
                                    value = countFormat.format(stats.dayParts.morning),
                                    label = stringResource(R.string.stats_morning),
                                    modifier = Modifier.weight(1f),
                                )
                                StatCell(
                                    value = countFormat.format(stats.dayParts.afternoon),
                                    label = stringResource(R.string.stats_afternoon),
                                    modifier = Modifier.weight(1f),
                                )
                                StatCell(
                                    value = countFormat.format(stats.dayParts.evening),
                                    label = stringResource(R.string.stats_evening),
                                    modifier = Modifier.weight(1f),
                                )
                                StatCell(
                                    value = countFormat.format(stats.dayParts.night),
                                    label = stringResource(R.string.stats_night),
                                    modifier = Modifier.weight(1f),
                                )
                            }
                        }
                    }

                    if (scopedLocations.isNotEmpty()) {
                        item {
                            SectionCard(titleRes = R.string.stats_places) {
                                PlacesContent(
                                    stats = stats,
                                    spotCount = scopedLocations.size,
                                    countFormat = countFormat,
                                    percentFormat = percentFormat,
                                )
                            }
                        }
                    }

                    if (stats.topTowns.isNotEmpty()) {
                        item {
                            SectionCard(titleRes = R.string.stats_towns) {
                                TownsContent(
                                    stats = stats,
                                    countFormat = countFormat,
                                    locale = locale,
                                )
                            }
                        }
                    }

                    if (allVehicles && stats.perVehicle.size > 1) {
                        item {
                            SectionCard(titleRes = R.string.stats_vehicles) {
                                val max = stats.perVehicle.maxOf { it.total }.coerceAtLeast(1)
                                stats.perVehicle.forEach { vehicle ->
                                    VehicleBars(
                                        name = state.vehicleNames[vehicle.vehicleId].orEmpty(),
                                        total = vehicle.total,
                                        max = max,
                                        countFormat = countFormat,
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun StatsHeader(onClose: () -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        TooltippedIconButton(
            imageVector = Icons.AutoMirrored.Filled.ArrowBack,
            label = stringResource(R.string.stats_back),
            onClick = onClose,
        )
        Text(
            text = stringResource(R.string.stats_title),
            style = MaterialTheme.typography.titleLarge,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.weight(1f),
        )
    }
}

@Composable
private fun EmptyStats() {
    Box(
        modifier = Modifier.fillMaxSize().padding(24.dp),
        contentAlignment = Alignment.Center,
    ) {
        Text(
            text = stringResource(R.string.stats_empty),
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

@Composable
private fun LoadingStats() {
    Box(
        modifier = Modifier.fillMaxSize().padding(24.dp),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            CircularProgressIndicator()
            Text(
                text = stringResource(R.string.stats_loading),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

@Composable
private fun SectionCard(
    @StringRes titleRes: Int?,
    content: @Composable ColumnScope.() -> Unit,
) {
    Card(modifier = Modifier.fillMaxWidth()) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            if (titleRes != null) {
                Text(
                    text = stringResource(titleRes),
                    style = MaterialTheme.typography.titleMedium,
                )
            }
            content()
        }
    }
}

@Composable
private fun StatCell(
    value: String,
    label: String,
    modifier: Modifier = Modifier,
) {
    Column(modifier = modifier) {
        Text(text = value, style = MaterialTheme.typography.titleLarge)
        Text(
            text = label,
            style = MaterialTheme.typography.labelMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

@Composable
private fun PlacesContent(
    stats: ParkingStats,
    spotCount: Int,
    countFormat: NumberFormat,
    percentFormat: NumberFormat,
) {
    if (stats.topPlaces.isEmpty()) {
        Text(
            text = stringResource(R.string.stats_places_empty),
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    } else {
        stats.topPlaces.forEach { place ->
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = formatAddress(place.street, place.locality) ?: place.street,
                    style = MaterialTheme.typography.bodyMedium,
                    modifier = Modifier.weight(1f),
                )
                Text(
                    text = countFormat.format(place.count),
                    style = MaterialTheme.typography.titleSmall,
                )
            }
        }
    }

    stats.repeatedSpot?.let { repeated ->
        HorizontalDivider()
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = stringResource(R.string.stats_repeated),
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                formatAddress(repeated.street, repeated.locality)?.let { address ->
                    Text(text = address, style = MaterialTheme.typography.bodyMedium)
                }
            }
            StatCell(
                value = countFormat.format(repeated.count),
                label = stringResource(R.string.stats_times),
            )
        }
        Text(
            text = stringResource(R.string.stats_repeated_note),
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }

    HorizontalDivider()
    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        StatCell(
            value = countFormat.format(stats.distinctPlaces),
            label = stringResource(R.string.stats_distinct_places),
            modifier = Modifier.weight(1f),
        )
        StatCell(
            value = percentFormat.format(stats.repeatRate),
            label = stringResource(R.string.stats_repeat_rate),
            modifier = Modifier.weight(1f),
        )
    }

    HorizontalDivider()
    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        StatCell(
            value = countFormat.format(stats.towns),
            label = stringResource(R.string.stats_towns),
            modifier = Modifier.weight(1f),
        )
        StatCell(
            value = countFormat.format(stats.spotsWithoutAddress),
            label = stringResource(R.string.stats_without_address),
            modifier = Modifier.weight(1f),
        )
    }
    Text(
        text = stringResource(R.string.stats_recent_note),
        style = MaterialTheme.typography.labelSmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
    Text(
        text = pluralStringResource(R.plurals.saved_spots, spotCount, spotCount),
        style = MaterialTheme.typography.labelSmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
}

/** The towns that hold the most spots, and the farthest one from the middle of them all. */
@Composable
private fun TownsContent(
    stats: ParkingStats,
    countFormat: NumberFormat,
    locale: Locale,
) {
    stats.topTowns.forEach { town ->
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = town.name,
                style = MaterialTheme.typography.bodyMedium,
                modifier = Modifier.weight(1f),
            )
            Text(
                text = countFormat.format(town.count),
                style = MaterialTheme.typography.titleSmall,
            )
        }
    }

    stats.farthestSpot?.let { farthest ->
        HorizontalDivider()
        Text(
            text = stringResource(R.string.stats_farthest),
            style = MaterialTheme.typography.labelMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Text(
            text = formatDistance(farthest.distanceMeters, locale),
            style = MaterialTheme.typography.titleLarge,
        )
        formatAddress(farthest.street, farthest.locality)?.let { address ->
            Text(text = address, style = MaterialTheme.typography.bodyMedium)
        }
        Text(
            text = stringResource(R.string.stats_farthest_note),
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

@Composable
private fun formatDistance(
    meters: Double,
    locale: Locale,
): String {
    val kilometres = meters / 1000.0
    val format =
        NumberFormat.getNumberInstance(locale).apply {
            maximumFractionDigits = if (kilometres < 10) 1 else 0
        }
    return stringResource(R.string.stats_distance_km, format.format(kilometres))
}

@Composable
private fun VehicleBars(
    name: String,
    total: Int,
    max: Int,
    countFormat: NumberFormat,
) {
    Column(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Text(text = name, style = MaterialTheme.typography.bodyMedium)
            Text(text = countFormat.format(total), style = MaterialTheme.typography.titleSmall)
        }
        Box(
            modifier =
                Modifier
                    .fillMaxWidth()
                    .height(6.dp)
                    .clip(CircleShape)
                    .background(MaterialTheme.colorScheme.surfaceVariant),
        ) {
            Box(
                modifier =
                    Modifier
                        .fillMaxWidth((total.toFloat() / max).coerceIn(0f, 1f))
                        .fillMaxHeight()
                        .background(MaterialTheme.colorScheme.primary),
            )
        }
    }
}
