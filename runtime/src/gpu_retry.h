#pragma once

// Adapted from Suspect's descriptor.rs retry_due (GPL-3.0-or-later).
// A failed GPU allocation may be transient. Limit repeated creation attempts
// while allowing the next attempt to recover after memory becomes available.
#include <algorithm>
#include <cstdint>

namespace leonida {

class GpuRetry {
public:
    bool due(std::uint64_t now_ms) const {
        if (!failed_) return true;
        const std::uint64_t delay = std::min<std::uint64_t>(1000ull << std::min(failures_ - 1, 6u), 60000);
        return now_ms >= last_ms_ && now_ms - last_ms_ >= delay;
    }

    void failed(std::uint64_t now_ms) {
        if (failures_ < 7) ++failures_;
        failed_ = true;
        last_ms_ = now_ms;
    }

    void reset() { *this = {}; }

private:
    bool failed_ = false;
    unsigned failures_ = 0;
    std::uint64_t last_ms_ = 0;
};

}  // namespace leonida
