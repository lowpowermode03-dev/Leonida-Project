#include "../src/gpu_retry.h"

#include <cstdio>

#define CHECK(x) do { if (!(x)) { std::fprintf(stderr, "line %d: %s\n", __LINE__, #x); return 1; } } while (0)

int main() {
    leonida::GpuRetry retry;
    CHECK(retry.due(0));
    retry.failed(0);
    CHECK(!retry.due(999));
    CHECK(retry.due(1000));
    retry.failed(1000);
    CHECK(!retry.due(2999));
    CHECK(retry.due(3000));
    retry.failed(3000);
    CHECK(!retry.due(2999));
    CHECK(!retry.due(6999));
    CHECK(retry.due(7000));
    for (unsigned i = 0; i < 100; ++i) retry.failed(10000);
    CHECK(!retry.due(69999));
    CHECK(retry.due(70000));
    retry.reset();
    CHECK(retry.due(0));
    return 0;
}
