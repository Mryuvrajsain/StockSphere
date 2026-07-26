import os
import pytest

@pytest.fixture(autouse=True, scope='session')
def setup_test_env():
    os.environ['USE_SQLITE'] = 'True'
    os.environ['USE_REDIS_CACHE'] = 'False'
