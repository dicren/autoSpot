package com.dicren.autospot.ui.stats

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentWidth
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import java.time.DayOfWeek

/** One bar of [BarChart]: a value and an optional label drawn under it. */
internal data class ChartBar(
    val value: Int,
    val label: String? = null,
)

/** A non-zero value always shows at least this much bar, or a single spot would be invisible. */
private const val MIN_BAR_FRACTION = 0.04f

/**
 * Bars on a shared baseline with a track behind each one, so an empty hour still reads as an hour
 * and not as a gap in the chart. Drawn with plain layout boxes instead of a canvas: it keeps the
 * labels as real text (screen readers included) and needs no drawing library.
 */
@Composable
internal fun BarChart(
    bars: List<ChartBar>,
    modifier: Modifier = Modifier,
    height: Dp = 88.dp,
) {
    val max = bars.maxOfOrNull { it.value }?.coerceAtLeast(1) ?: 1
    val track = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.35f)
    Column(modifier = modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth().height(height),
            horizontalArrangement = Arrangement.spacedBy(2.dp),
            verticalAlignment = Alignment.Bottom,
        ) {
            bars.forEach { bar ->
                Box(
                    modifier = Modifier.weight(1f).fillMaxHeight(),
                    contentAlignment = Alignment.BottomCenter,
                ) {
                    Box(
                        modifier =
                            Modifier
                                .fillMaxSize()
                                .clip(RoundedCornerShape(2.dp))
                                .background(track),
                    )
                    if (bar.value > 0) {
                        Box(
                            modifier =
                                Modifier
                                    .fillMaxWidth()
                                    .fillMaxHeight((bar.value.toFloat() / max).coerceAtLeast(MIN_BAR_FRACTION))
                                    .clip(RoundedCornerShape(topStart = 2.dp, topEnd = 2.dp))
                                    .background(MaterialTheme.colorScheme.primary),
                        )
                    }
                }
            }
        }
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(2.dp),
        ) {
            bars.forEach { bar ->
                Box(modifier = Modifier.weight(1f), contentAlignment = Alignment.Center) {
                    Text(
                        text = bar.label.orEmpty(),
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        softWrap = false,
                        // Two-digit labels ("12", "18") are wider than one of twenty-four cells;
                        // letting them overflow into the empty neighbours keeps them readable.
                        modifier = Modifier.wrapContentWidth(unbounded = true),
                    )
                }
            }
        }
    }
}

/**
 * The weekday × hour grid. Rows follow the locale's week, like the history calendar, and the colour
 * is the same primary as the bars so a busy slot reads at a glance.
 */
@Composable
internal fun WeekdayHourHeatmap(
    values: List<List<Int>>,
    firstDayOfWeek: DayOfWeek,
    labels: List<String>,
    modifier: Modifier = Modifier,
) {
    val max = (values.flatten().maxOrNull() ?: 0).coerceAtLeast(1)
    val order = (0..6).map { (firstDayOfWeek.value - 1 + it) % 7 }
    val empty = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.35f)
    val filled = MaterialTheme.colorScheme.primary

    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(3.dp),
    ) {
        order.forEachIndexed { row, isoIndex ->
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Text(
                    text = labels.getOrElse(row) { "" },
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.width(14.dp),
                    maxLines = 1,
                )
                Row(
                    modifier = Modifier.weight(1f),
                    horizontalArrangement = Arrangement.spacedBy(1.dp),
                ) {
                    repeat(24) { hour ->
                        val count = values.getOrNull(isoIndex)?.getOrNull(hour) ?: 0
                        Box(
                            modifier =
                                Modifier
                                    .weight(1f)
                                    .aspectRatio(1f)
                                    .clip(RoundedCornerShape(1.dp))
                                    .background(cellColor(count, max, empty, filled)),
                        )
                    }
                }
            }
        }
    }
}

private fun cellColor(
    count: Int,
    max: Int,
    empty: Color,
    filled: Color,
): Color = if (count == 0) empty else filled.copy(alpha = 0.2f + 0.8f * (count.toFloat() / max))
